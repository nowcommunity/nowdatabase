import { Request, Response, Router } from 'express'
import {
  getAllLocalities,
  InvalidLocalityFieldsError,
  parseLocalityListFields,
  canEditRestrictedWriteLocality,
  canEditRestrictedUserStillEditLocality,
  getLocalityDetails,
  normalizeLocalityAges,
  validateEntireLocality,
} from '../services/locality'
import { fixBigInt } from '../utils/common'
import { EditDataType, EditMetaData, LocalityDetailsType, Role } from '../../../frontend/src/shared/types'
import { AccessError, requireOneOf } from '../middlewares/authorizer'
import { deleteLocality, writeLocality } from '../services/write/locality'
import { buildDwcLocalityArchiveZipBuffer } from '../services/dwcArchiveExportLocalities'
import { currentDateAsString } from '../../../frontend/src/shared/currentDateAsString'
import { parseRequiredNumericIdsBody } from './utils/exportFilters'

const router = Router()

router.get('/all', async (req, res) => {
  let fields: ReturnType<typeof parseLocalityListFields>
  try {
    fields = parseLocalityListFields(req.query.fields)
  } catch (error) {
    if (error instanceof InvalidLocalityFieldsError) return res.status(400).send({ error: error.message })
    throw error
  }
  const localities = await getAllLocalities(req.user, fields)
  return res.status(200).send(localities)
})

const sendDwcArchive = async (ids: number[] | undefined, res: Response) => {
  const zipBuffer = await buildDwcLocalityArchiveZipBuffer(ids)
  res.setHeader('Content-Type', 'application/zip')
  res.setHeader('Content-Disposition', `attachment; filename="now_dwc_localities_export_${currentDateAsString()}.zip"`)
  return res.status(200).send(zipBuffer)
}

router.get('/export/dwc-archive', requireOneOf([Role.Admin]), async (_req, res) => {
  return sendDwcArchive(undefined, res)
})

router.post('/export/dwc-archive', requireOneOf([Role.Admin]), async (req, res) => {
  let ids: number[]
  try {
    ids = parseRequiredNumericIdsBody(req.body)
  } catch (error) {
    return res.status(400).send({ error: error instanceof Error ? error.message : 'Invalid export filters.' })
  }
  return sendDwcArchive(ids, res)
})

router.get('/:id/occurrences', async (req, res) => {
  const id = parseInt(req.params.id)
  const locality = await getLocalityDetails(id, req.user)
  if (!locality) return res.status(404).send()
  return res.status(200).send(fixBigInt(locality.now_ls))
})

router.get('/:id', async (req, res) => {
  const id = parseInt(req.params.id)
  const locality = await getLocalityDetails(id, req.user)
  if (!locality) return res.status(404).send()
  return res.status(200).send(fixBigInt(locality))
})

router.put(
  '/',
  requireOneOf([Role.Admin, Role.EditUnrestricted, Role.EditRestricted]),
  async (req: Request<object, object, { locality: EditDataType<LocalityDetailsType> & EditMetaData }>, res) => {
    const { comment, references, ...editedLocality } = req.body.locality
    if (req.user?.role === Role.EditRestricted) {
      const hasAccess = await canEditRestrictedWriteLocality(editedLocality, req.user)
      if (!hasAccess) throw new AccessError()
    }
    const normalizedLocality = normalizeLocalityAges(editedLocality)
    const validationErrors = await validateEntireLocality({ ...normalizedLocality, references: references })
    if (validationErrors.length > 0) {
      const hasCollectingMethodError = validationErrors.some(
        validationError => validationError.name === 'now_coll_meth' && validationError.error
      )
      if (hasCollectingMethodError) {
        return res.status(400).send({ error: validationErrors })
      }
      return res.status(403).send({ error: validationErrors })
    }
    const result = await writeLocality(normalizedLocality, comment, references, req.user)
    if (req.user?.role === Role.EditRestricted) {
      const editAccess = await canEditRestrictedUserStillEditLocality(result!, req.user)
      return res.status(200).send({ id: result, editAccess })
    }
    return res.status(200).send({ id: result })
  }
)

router.delete('/:id', requireOneOf([Role.Admin, Role.EditUnrestricted]), async (req, res) => {
  const id = parseInt(req.params.id)
  await deleteLocality(id, req.user!)
  res.status(200).send()
})

export default router
