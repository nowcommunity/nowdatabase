import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { useNotify } from '@/hooks/notification'
import { useDeleteProjectMutation, useEditProjectMutation, useGetProjectDetailsQuery } from '@/redux/projectReducer'
import { validateProject, validateProjectFields } from '@/shared/validators/project'
import { CircularProgress } from '@mui/material'
import { DetailView, TabType } from '../DetailView/DetailView'
import { CoordinatorTab } from './Tabs/CoordinatorTab'

import type { EditDataType, ProjectDetailsType } from '@/shared/types'

import { formatValidationErrors, isBackendMiscError, isBackendValidationError } from '@/shared/errorHandling'

export const ProjectDetails = () => {
  const { id } = useParams()
  const projectId = useMemo(() => (id ? parseInt(id) : null), [id])
  const { isLoading, isError, error, data } = useGetProjectDetailsQuery(id!, { skip: !projectId })
  const [deleteProject, { isLoading: isDeleting }] = useDeleteProjectMutation()
  const [editProject, { isLoading: isUpdating }] = useEditProjectMutation()
  const { notify } = useNotify()
  const navigate = useNavigate()

  if (isError) {
    if ('status' in error && error.status === 403) {
      return <div>Your user is not authorized to view this page.</div>
    }
    return <div>Error loading data</div>
  }
  if (isLoading || !data || isDeleting || isUpdating) return <CircularProgress />

  const deleteFunction = async () => {
    if (!projectId) return

    try {
      await deleteProject(projectId).unwrap()
      notify('Deleted project successfully.')
      navigate('/project')
    } catch (e) {
      if (isBackendMiscError(e)) {
        notify(e.data.error, 'error')
      } else {
        notify('Could not edit item. Unknown error happened.', 'error')
      }
    }
  }

  const tabs: TabType[] = [
    {
      title: 'Project',
      content: <CoordinatorTab />,
    },
  ]

  const onWrite = async (editData: EditDataType<ProjectDetailsType>) => {
    if (!projectId) return

    try {
      await editProject(editData).unwrap()
      notify('Saved project successfully.')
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

  return (
    <DetailView
      tabs={tabs}
      data={data}
      validator={validateProject}
      validateFields={validateProjectFields}
      deleteFunction={deleteFunction}
      onWrite={onWrite}
    />
  )
}
