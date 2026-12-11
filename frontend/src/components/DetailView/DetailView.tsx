import { useSearchParams } from 'react-router-dom'
import { Box, Button, Paper, Tooltip, Stack, Tab, Tabs, useTheme } from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import { useState, JSX, useEffect } from 'react'
import {
  DetailContextProvider,
  ModeOptions,
  ModeType,
  makeEditData,
  modeOptionToMode,
  useDetailContext,
} from './Context/DetailContext'
import {
  DropdownOption,
  DropdownOptionValue,
  DropdownSelector,
  DropdownSelectorWithSearch,
  EditableTextField,
  RadioSelector,
} from './common/editingComponents'
import { DetailBrowser } from './DetailBrowser'
import { StagingView } from './StagingView'
import { ErrorBox, ReturnButton, WriteButton, type WriteResult } from './components'
import { ValidationObject } from '@/shared/validators/validator'
import { EditDataType } from '@/shared/types'
import { usePageContext } from '../Page'
import { ContactForm } from './common/ContactForm'
import { useSyncTabSearch } from '@/hooks/useSyncTabSearch'
import { useUnsavedChangesPrompt } from '@/hooks/useUnsavedChangesPrompt'
import { UnsavedChangesProvider } from '../UnsavedChangesProvider'

export type TabType = { title: string; content: JSX.Element }

type CommonTextFieldOptions = { disabled?: boolean; big?: boolean; readonly?: boolean }

export type TextFieldOptions =
  | ({ type?: 'text'; trim?: boolean; handleSetEditData?: (value: string) => void } & CommonTextFieldOptions)
  | ({
      type: 'number'
      integerOnly?: boolean
      min?: number
      max?: number
      round?: number
      handleSetEditData?: (value: number | '') => void
    } & CommonTextFieldOptions)
  | ({ type: 'date'; handleSetEditData?: (value: string) => void } & CommonTextFieldOptions)

export type OptionalRadioSelectionProps = {
  defaultValue?: DropdownOptionValue
  handleSetEditData?: (value: number | string | boolean) => void
  preserveEmptyValue?: boolean
}

export type FieldsWithErrorsType = { [field: string]: ValidationObject }
export type SetFieldsWithErrorsType = (
  updaterFn: (prevFieldsWithErrors: FieldsWithErrorsType) => FieldsWithErrorsType
) => void

const EditToggleButton = <T,>({
  canEdit,
  isInitiallyNew,
  setFieldsWithErrors,
}: {
  canEdit: boolean
  isInitiallyNew: boolean
  setFieldsWithErrors: SetFieldsWithErrorsType
}) => {
  const { mode, setMode, resetEditData } = useDetailContext<T>()

  if (!canEdit || isInitiallyNew) return null

  const handleClick = () => {
    if (!mode.read) {
      resetEditData()
      setFieldsWithErrors(() => ({}))
    }

    setMode(!mode.read ? 'read' : 'edit')
  }

  return (
    <Button
      id="edit-button"
      onClick={handleClick}
      variant={mode.read ? 'contained' : 'outlined'}
      style={{ width: '12em', height: '3em' }}
    >
      <EditIcon style={{ marginRight: '0.5em' }} /> {mode.read ? 'Edit' : 'Cancel edit'}
    </Button>
  )
}

export const DetailView = <T extends object>({
  tabs,
  data,
  onWrite,
  validator,
  validateFields,
  isNew = false,
  isUserPage = false,
  isPersonPage = false,
  isCrossSearchPage = false,
  taxonomy = false,
  hasStagingMode = false,
  deleteFunction,
  deleteDisabled = false,
  deleteDisabledReason,
  wrapWithUnsavedChangesProvider = true,
}: {
  tabs: TabType[]
  data: T
  onWrite?: (
    editData: EditDataType<T>,
    setEditData: (editData: EditDataType<T>) => void,
    markEditDataClean?: (editData?: EditDataType<T>) => void
  ) => Promise<WriteResult>
  validator: (editData: EditDataType<T>, field: keyof EditDataType<T>) => ValidationObject
  validateFields?: (editData: EditDataType<T>) => ValidationObject[]
  isNew?: boolean
  isUserPage?: boolean
  isPersonPage?: boolean
  isCrossSearchPage?: boolean
  taxonomy?: boolean
  hasStagingMode?: boolean
  deleteFunction?: () => Promise<void>
  deleteDisabled?: boolean
  deleteDisabledReason?: string
  wrapWithUnsavedChangesProvider?: boolean
}) => {
  const [searchParams] = useSearchParams()
  const theme = useTheme()
  const getUrl = () => {
    const tabFromUrl = searchParams.get('tab')
    if (typeof tabFromUrl !== 'string' || isNaN(parseInt(tabFromUrl))) return 0
    return parseInt(tabFromUrl)
  }
  const { editRights, createDocumentTitle } = usePageContext()
  const [mode, setModeState] = useState<ModeType>(isNew ? modeOptionToMode['new'] : modeOptionToMode['read'])
  const [fieldsWithErrors, setFieldsWithErrors] = useState<FieldsWithErrorsType>({})
  const [tab, setTab] = useState(getUrl())
  useSyncTabSearch(tab)

  useEffect(() => {
    document.title = createDocumentTitle(data)
  })

  const setMode = (newMode: ModeOptions) => {
    setModeState(modeOptionToMode[newMode])
  }

  const textField = (field: keyof EditDataType<T>, options?: TextFieldOptions) => (
    <EditableTextField<T> field={field} {...options} />
  )

  const dropdown = (
    field: keyof EditDataType<T>,
    options: Array<DropdownOption | string>,
    name: string,
    disabled?: boolean
  ) => <DropdownSelector field={field} options={options} name={name} disabled={disabled} />

  const dropdownWithSearch = (
    field: keyof EditDataType<T>,
    options: Array<DropdownOption | string>,
    name: string,
    disabled?: boolean,
    label?: string
  ) => <DropdownSelectorWithSearch field={field} options={options} name={name} disabled={disabled} label={label} />

  const onDelete = () => {
    if (!window.confirm('Are you sure you want to delete this item? This operation cannot be undone.')) return
    if (deleteFunction) void deleteFunction()
  }

  const radioSelection = (
    field: keyof EditDataType<T>,
    options: Array<DropdownOption | string>,
    name: string,
    optionalRadioSelectionProps?: OptionalRadioSelectionProps
  ) => <RadioSelector field={field} options={options} name={name} {...optionalRadioSelectionProps} />

  const bigTextField = (field: keyof EditDataType<T>) => <EditableTextField<T> field={field} type="text" big />

  const initialState = {
    data,
    mode,
    setMode,
    editData: makeEditData(data),
    textField,
    dropdown,
    dropdownWithSearch,
    radioSelection,
    bigTextField,
    validator,
    validateFields,
    fieldsWithErrors,
    setFieldsWithErrors,
  }

  const paperProps = {
    style: { minHeight: '10em', padding: '1em', backgroundColor: theme.palette.grey[300] },
    elevation: 5,
  }

  const stagingView = (
    <Paper {...paperProps}>
      <Box sx={{ display: 'flex', flexDirection: 'column', rowGap: '1em' }}>
        <StagingView />
      </Box>
    </Paper>
  )

  const tabView = (
    <>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        {tabs.length > 1 && (
          <Tabs variant="scrollable" value={tab} onChange={(_event, newValue) => setTab(newValue as number)}>
            {tabs.map(tab => (
              <Tab key={tab.title} label={tab.title} />
            ))}
          </Tabs>
        )}
      </Box>
      <Paper {...paperProps}>
        <Box sx={{ display: 'flex', flexDirection: 'column', rowGap: '1em' }}>{tabs[tab].content}</Box>
      </Paper>
    </>
  )

  const UnsavedChangesTracker = () => {
    const { isDirty, mode } = useDetailContext<T>()
    useUnsavedChangesPrompt(!mode.read && isDirty)
    return null
  }

  const content = (
    <Stack rowGap={2}>
      <DetailContextProvider contextState={initialState}>
        <UnsavedChangesTracker />
        {!isUserPage && (
          <Box>
            <DetailBrowser<T> isCrossSearch={isCrossSearchPage} />
          </Box>
        )}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
          <Box sx={{ display: 'flex' }} gap={3}>
            {!isUserPage && <ReturnButton />}
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} gap={1}>
            {!isPersonPage && !isNew && <ContactForm<T> buttonText="Contact" />}
            <EditToggleButton<T>
              canEdit={!!editRights.edit && !mode.staging}
              isInitiallyNew={initialState.mode.new}
              setFieldsWithErrors={setFieldsWithErrors}
            />
            {editRights.delete && !isNew && !isUserPage && (
              <Tooltip title={deleteDisabled ? (deleteDisabledReason ?? '') : ''}>
                <span>
                  <Button
                    id="delete-button"
                    onClick={onDelete}
                    variant="contained"
                    sx={{ width: '8em', height: '3em' }}
                    color="error"
                    disabled={deleteDisabled}
                  >
                    Delete
                  </Button>
                </span>
              </Tooltip>
            )}
            {!mode.read && <ErrorBox />}
            {(!mode.read || initialState.mode.new) && onWrite && (
              <WriteButton onWrite={onWrite} taxonomy={taxonomy} hasStagingMode={hasStagingMode} />
            )}
          </Box>
        </Box>
        {mode.staging ? stagingView : tabView}
      </DetailContextProvider>
    </Stack>
  )

  if (!wrapWithUnsavedChangesProvider) {
    return content
  }

  return <UnsavedChangesProvider>{content}</UnsavedChangesProvider>
}
