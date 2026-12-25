import { useParams, useNavigate } from 'react-router-dom'
import {
  useDeletePersonMutation,
  useEditPersonMutation,
  useGetPersonDetailsIdMutation,
  useGetPersonDetailsQuery,
} from '../../redux/personReducer'
import { CircularProgress } from '@mui/material'
import { DetailView, TabType } from '../DetailView/DetailView'
import { PersonTab } from './Tabs/PersonTab'
import { PersonRelationsTab } from './Tabs/PersonRelationsTab'
import { useUser } from '@/hooks/user'
import { EditDataType, PersonDetailsType, Role } from '@/shared/types'
import { validatePerson, validatePersonFields } from '@/shared/validators/person'
import { useNotify } from '@/hooks/notification'
import { useEffect } from 'react'
import { emptyPerson } from '../DetailView/common/defaultValues'
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query'
import { formatValidationErrors, isBackendMiscError, isBackendValidationError } from '@/shared/errorHandling'

const getDeleteErrorMessage = (error: unknown): string => {
  const fetchError = error as FetchBaseQueryError
  if (
    fetchError &&
    typeof fetchError === 'object' &&
    'data' in fetchError &&
    fetchError.data &&
    typeof fetchError.data === 'object' &&
    'message' in fetchError.data &&
    typeof fetchError.data.message === 'string'
  ) {
    return fetchError.data.message
  }

  return 'Could not delete person.'
}

export const PersonDetails = () => {
  const { id: idFromUrl } = useParams()
  const user = useUser()
  const [editPersonRequest, { isLoading: mutationLoading }] = useEditPersonMutation()
  const [deletePersonRequest, { isLoading: deleteLoading }] = useDeletePersonMutation()
  const { notify } = useNotify()
  const navigate = useNavigate()

  // A bit convoluted, but this is to allow using the same component for user's own page
  // while omitting some detailview buttons like 'return to table' and browsing.
  // We designate special id 'user-page' instead of normal initials to mean current user's own page.
  const isUserPage = idFromUrl === 'user-page'
  const id = isUserPage ? user.initials : idFromUrl
  const isNew = idFromUrl === 'new'

  const { isLoading, isError, data } = useGetPersonDetailsQuery(id!, { skip: isNew })
  const [getPersonDetailsId] = useGetPersonDetailsIdMutation()

  useEffect(() => {
    if (!isUserPage && user.role !== Role.Admin) {
      // if user has navigated to any person details page through the url, they are redirected to user-page instead
      navigate('/person/user-page')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const personExists = async (initials: string) => {
    try {
      const isPerson = await getPersonDetailsId(initials).unwrap()
      if (isPerson) return true
      return false
    } catch {
      return false
    }
  }

  const onWrite = async (editData: EditDataType<PersonDetailsType>) => {
    if (!editData.initials) return
    try {
      if (isNew && (await personExists(editData.initials))) {
        notify('Initials already exists. Select Edit.', 'error')
        return
      }
      const { initials } = await editPersonRequest(editData).unwrap()
      notify('Saved person successfully.')
      if (isUserPage) {
        setTimeout(() => navigate('/person/user-page'), 15)
      } else {
        setTimeout(() => navigate(`/person/${initials}`), 15)
      }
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

  if (isError) return <div>Error loading data</div>
  if (isLoading || (!data && !isNew) || mutationLoading || deleteLoading) return <CircularProgress />

  const deleteFunction = async () => {
    if (!id) return

    try {
      await deletePersonRequest(id).unwrap()
      notify('Deleted person successfully.')
      navigate('/person')
    } catch (error) {
      notify(getDeleteErrorMessage(error), 'error')
    }
  }

  const tabs: TabType[] = [
    {
      title: 'Person',
      content: <PersonTab />,
    },
    {
      title: 'Relations',
      content: <PersonRelationsTab />,
    },
  ]

  return (
    <DetailView
      onWrite={onWrite}
      isNew={isNew}
      isUserPage={isUserPage}
      isPersonPage={true}
      tabs={tabs}
      data={isNew ? emptyPerson : data!}
      validator={validatePerson}
      validateFields={validatePersonFields}
      deleteFunction={deleteFunction}
    />
  )
}
