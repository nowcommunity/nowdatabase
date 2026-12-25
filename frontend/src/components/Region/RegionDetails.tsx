import { useNavigate, useParams } from 'react-router-dom'
import { useEditRegionMutation, useGetRegionDetailsQuery, useDeleteRegionMutation } from '../../redux/regionReducer'
import { CircularProgress } from '@mui/material'
import { DetailView, TabType } from '../DetailView/DetailView'
import { CoordinatorTab } from './Tabs/CoordinatorTab'
import { EditDataType, RegionDetails as RegionDetailsType } from '@/shared/types'
import { useNotify } from '@/hooks/notification'
import { validateRegion, validateRegionFields } from '@/shared/validators/region'
import { useEffect } from 'react'
import { emptyRegion } from '../DetailView/common/defaultValues'
import { formatValidationErrors, isBackendMiscError, isBackendValidationError } from '@/shared/errorHandling'

export const RegionDetails = () => {
  const { id } = useParams()
  const isNew = id === 'new'
  const { isLoading, isError, data } = useGetRegionDetailsQuery(id!, { skip: isNew })
  const [editRegionRequest, { isLoading: mutationLoading }] = useEditRegionMutation()
  const [deleteMutation, { isSuccess: deleteSuccess, isError: deleteError }] = useDeleteRegionMutation()
  const { notify } = useNotify()
  const navigate = useNavigate()

  useEffect(() => {
    if (deleteSuccess) {
      notify('Deleted item successfully.')
      navigate('/region')
    } else if (deleteError) {
      notify('Could not delete item. Error happened.', 'error')
    }
  }, [deleteSuccess, deleteError, notify, navigate])

  if (isError) return <div>Error loading data</div>

  if (isLoading || (!data && !isNew) || mutationLoading) return <CircularProgress />

  const onWrite = async (editData: EditDataType<RegionDetailsType>) => {
    try {
      const { reg_coord_id } = await editRegionRequest(editData).unwrap()
      notify('Saved region successfully.')
      setTimeout(() => navigate(`/region/${reg_coord_id}`), 15)
    } catch (e) {
      if (isBackendValidationError(e)) {
        notify('Following validators failed: ' + formatValidationErrors(e), 'error')
      } else if (isBackendMiscError(e)) {
        notify(e.data.error, 'error')
      } else {
        notify('Could not edit item. Unknown error happened.', 'error')
      }
    }
  }

  const deleteFunction = async () => {
    try {
      await deleteMutation(parseInt(id!)).unwrap()
    } catch {
      // Let deleteError drive the user-facing notification without leaking an uncaught rejection.
    }
  }

  const tabs: TabType[] = [
    {
      title: 'Regional',
      content: <CoordinatorTab />,
    },
  ]

  return (
    <DetailView
      tabs={tabs}
      isNew={isNew}
      data={isNew ? emptyRegion : data!}
      onWrite={onWrite}
      validator={validateRegion}
      validateFields={validateRegionFields}
      deleteFunction={deleteFunction}
    />
  )
}
