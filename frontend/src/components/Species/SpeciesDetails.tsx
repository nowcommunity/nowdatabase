import { useNavigate, useParams } from 'react-router-dom'
import { useDeleteSpeciesMutation, useEditSpeciesMutation, useGetSpeciesDetailsQuery } from '../../redux/speciesReducer'
import { CircularProgress } from '@mui/material'
import { DetailView, TabType } from '../DetailView/DetailView'
import { DietTab } from './Tabs/DietTab'
import { LocalityTab } from './Tabs/LocalityTab'
import { LocalitySpeciesTab } from './Tabs/LocalitySpeciesTab'
import { LocomotionTab } from './Tabs/LocomotionTab'
import { SizeTab } from './Tabs/SizeTab'
import { SynonymTab } from './Tabs/SynonymTab'
import { TaxonomyTab } from './Tabs/TaxonomyTab'
import { TeethTab } from './Tabs/TeethTab'
import { UpdateTab } from '../DetailView/common/UpdateTab'
import { EditDataType, SpeciesDetailsType } from '@/shared/types'
import { validateSpecies, validateSpeciesFields } from '@/shared/validators/species'
import { emptySpecies } from '../DetailView/common/defaultValues'
import { useNotify } from '@/hooks/notification'
import { useEffect, useState } from 'react'
import { fixNullValuesInTaxonomyFields } from '@/util/taxonomyUtilities'
import { occurrenceLabels } from '@/constants/occurrenceLabels'
import { formatValidationErrors, isBackendMiscError, isBackendValidationError } from '@/shared/errorHandling'

export const SpeciesDetails = ({
  wrapWithUnsavedChangesProvider = true,
}: {
  wrapWithUnsavedChangesProvider?: boolean
} = {}) => {
  const { id } = useParams()
  const isNew = id === 'new'
  const [editSpeciesRequest, { isLoading: mutationLoading }] = useEditSpeciesMutation()
  const { isError, isFetching, data } = useGetSpeciesDetailsQuery(encodeURIComponent(id!), { skip: isNew })
  const { notify } = useNotify()
  const navigate = useNavigate()
  const [deleteMutation, { isSuccess: deleteSuccess, isError: deleteError }] = useDeleteSpeciesMutation()
  const [modifiedData, setModifiedData] = useState<SpeciesDetailsType | undefined>()

  useEffect(() => {
    if (deleteSuccess) {
      notify('Deleted item successfully.')
      navigate('/species')
    } else if (deleteError) {
      notify('Could not delete item. Error happened.', 'error')
    }
  }, [deleteSuccess, deleteError, notify, navigate])

  useEffect(() => {
    // changes subclass, suborder, subfamily and taxonomic_status from null to empty string to make validators work
    // this should be removed if validators are improved in the future
    if (data) {
      const fixedSpeciesData = fixNullValuesInTaxonomyFields(data)
      setModifiedData(fixedSpeciesData)
    }
  }, [data])

  if (isError) return <div>Error loading data</div>
  if (isFetching || (!modifiedData && !isNew) || mutationLoading) return <CircularProgress />

  const deleteFunction = async () => {
    await deleteMutation(parseInt(id!)).unwrap()
  }

  const onWrite = async (editData: EditDataType<SpeciesDetailsType>) => {
    try {
      const { species_id } = await editSpeciesRequest(editData).unwrap()
      notify('Saved species entry successfully.')
      setTimeout(() => navigate(`/species/${species_id}`), 15)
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

  const tabs: TabType[] = [
    {
      title: 'Taxonomy',
      content: <TaxonomyTab />,
    },
    {
      title: 'Synonyms',
      content: <SynonymTab />,
    },
    {
      title: 'Diet',
      content: <DietTab />,
    },
    {
      title: 'Locomotion',
      content: <LocomotionTab />,
    },
    {
      title: 'Size',
      content: <SizeTab />,
    },
    {
      title: 'Teeth',
      content: <TeethTab />,
    },
    {
      title: 'Localities',
      content: <LocalityTab />,
    },
    {
      title: occurrenceLabels.plural,
      content: <LocalitySpeciesTab />,
    },
    {
      title: 'Updates',
      content: <UpdateTab refFieldName="now_sr" updatesFieldName="now_sau" prefix="sau" />,
    },
  ]

  return (
    <DetailView
      tabs={tabs}
      data={isNew ? emptySpecies : modifiedData!}
      onWrite={onWrite}
      isNew={isNew}
      taxonomy={true}
      hasStagingMode
      validator={validateSpecies}
      validateFields={validateSpeciesFields}
      deleteFunction={deleteFunction}
      wrapWithUnsavedChangesProvider={wrapWithUnsavedChangesProvider}
    />
  )
}
