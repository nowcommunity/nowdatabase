import { useUser } from '@/hooks/user'
import { Role } from '@/shared/types'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import '@testing-library/jest-dom'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { usePageContext } from '../Page'
import { TableView } from './TableView'

/**
 * Tests in this file use tables with serverSidePagination set to true, because that way we can easily read values from SqlColumnFilters, SqlOffset etc.
 * These should be changed in the future to instead read the state of the created table directly,
 * so we can have separate tests for normal tables and serverSidePagination tables.
 */

type CapturedTableOptions = {
  data?: Array<{ id: string; name: string }>
  onColumnFiltersChange?: (filters: Array<{ id: string; value: unknown }>) => void
  onSortingChange?: (sorting: Array<{ id: string; desc: boolean }>) => void
  onPaginationChange?: (pagination: { pageIndex: number; pageSize: number }) => void
  onColumnVisibilityChange?: (visibility: Record<string, boolean>) => void
  state?: {
    columnVisibility?: Record<string, boolean>
    pagination?: { pageIndex: number; pageSize: number }
  }
}

let mockPrePaginationRows: Array<{ original: { id: string; name: string } }> = []
let lastMaterialReactTableOptions: CapturedTableOptions | null = null

jest.mock('material-react-table', () => {
  const table = {
    getPrePaginationRowModel: () => ({ rows: mockPrePaginationRows }),
  }
  return {
    useMaterialReactTable: (options: CapturedTableOptions) => {
      lastMaterialReactTableOptions = options
      return table
    },
    MaterialReactTable: () => {
      const data = lastMaterialReactTableOptions?.data ?? []
      const pagination = lastMaterialReactTableOptions?.state?.pagination ?? { pageIndex: 0, pageSize: data.length }
      const firstVisibleRow = pagination.pageIndex * pagination.pageSize
      const visibleRows = data.slice(firstVisibleRow, firstVisibleRow + pagination.pageSize)

      return (
        <div data-testid="material-react-table">
          {visibleRows.map(row => (
            <div key={row.id} data-testid={`table-row-${row.id}`}>
              {row.name}
            </div>
          ))}
        </div>
      )
    },
  }
})

jest.mock('../Page', () => ({
  usePageContext: jest.fn(),
}))

jest.mock('@/hooks/user', () => ({
  useUser: jest.fn(),
}))

let mockLocationSearch = ''
let mockNavigate = jest.fn()

jest.mock('react-router-dom', () => ({
  ...jest.requireActual<typeof import('react-router-dom')>('react-router-dom'),
  useLocation: () => ({ search: mockLocationSearch, pathname: '/table' }),
  useNavigate: () => mockNavigate,
}))

jest.mock('./TableToolBar', () => ({
  TableToolBar: () => <div data-testid="table-toolbar" />,
}))

type TestRow = {
  id: string
  name: string
  basin?: string
  full_count?: number
}

const mockUsePageContext = usePageContext as jest.Mock
const mockUseUser = useUser as jest.Mock

describe('TableView table help integration', () => {
  beforeEach(() => {
    mockLocationSearch = ''
    mockNavigate = jest.fn()
    window.sessionStorage.clear()
    window.localStorage.clear()
    lastMaterialReactTableOptions = null
    mockPrePaginationRows = []
    mockUsePageContext.mockReturnValue({
      editRights: {},
      idList: [],
      idFieldName: 'id',
      viewName: 'test',
      previousTableUrls: [],
      createTitle: () => '',
      createSubtitle: () => '',
      sqlLimit: 25,
      sqlOffset: 0,
      sqlColumnFilters: [],
      sqlOrderBy: [],
      setIdList: jest.fn(),
      setSqlLimit: jest.fn(),
      setSqlOffset: jest.fn(),
      setSqlColumnFilters: jest.fn(),
      setSqlOrderBy: jest.fn(),
      setPreviousTableUrls: jest.fn(),
    })

    mockUseUser.mockReturnValue({
      token: null,
      username: null,
      role: Role.ReadOnly,
      initials: null,
      localities: [],
      isFirstLogin: undefined,
    })
  })

  it('sets server-paginated ids from the returned data rows', async () => {
    const setIdList = jest.fn()
    mockUsePageContext.mockReturnValue({
      editRights: {},
      idList: [],
      idFieldName: 'id',
      viewName: 'test',
      previousTableUrls: [],
      createTitle: () => '',
      createSubtitle: () => '',
      sqlLimit: 25,
      sqlOffset: 0,
      sqlColumnFilters: [],
      sqlOrderBy: [],
      setIdList,
      setSqlLimit: jest.fn(),
      setSqlOffset: jest.fn(),
      setSqlColumnFilters: jest.fn(),
      setSqlOrderBy: jest.fn(),
      setPreviousTableUrls: jest.fn(),
    })
    mockPrePaginationRows = [{ original: { id: 'stale-row', name: 'Stale row' } }]

    const renderTable = (data: TestRow[]) => (
      <TableView<TestRow>
        title="Test Table"
        idFieldName="id"
        columns={[{ header: 'Name', accessorKey: 'name' }]}
        visibleColumns={{ name: true }}
        data={data}
        url="test"
        isFetching={false}
        serverSidePagination
      />
    )
    const { rerender } = render(
      renderTable([
        { id: 'current-1', name: 'Current row 1', full_count: 4 },
        { id: 'current-2', name: 'Current row 2', full_count: 4 },
      ])
    )

    await waitFor(() => {
      expect(setIdList).toHaveBeenLastCalledWith(['current-1', 'current-2'])
    })

    act(() => {
      lastMaterialReactTableOptions?.onPaginationChange?.({ pageIndex: 1, pageSize: 25 })
    })

    await waitFor(() => {
      expect(lastMaterialReactTableOptions?.state?.pagination?.pageIndex).toBe(1)
    })

    rerender(
      renderTable([
        { id: 'current-3', name: 'Current row 3', full_count: 4 },
        { id: 'current-4', name: 'Current row 4', full_count: 4 },
      ])
    )

    await waitFor(() => {
      expect(setIdList).toHaveBeenLastCalledWith(['current-3', 'current-4'])
      expect(lastMaterialReactTableOptions?.state?.pagination?.pageIndex).toBe(1)
    })
  })

  it('uses defaultSorting when URL sorting is explicitly empty', async () => {
    mockLocationSearch = '?&columnfilters=[]&sorting=[]&pagination={"pageIndex":0,"pageSize":25}'

    const setSqlOrderBy = jest.fn()
    mockUsePageContext.mockReturnValue({
      editRights: {},
      idList: [],
      idFieldName: 'id',
      viewName: 'test',
      previousTableUrls: [],
      createTitle: () => '',
      createSubtitle: () => '',
      sqlLimit: 25,
      sqlOffset: 0,
      sqlColumnFilters: [],
      sqlOrderBy: [],
      setIdList: jest.fn(),
      setSqlLimit: jest.fn(),
      setSqlOffset: jest.fn(),
      setSqlColumnFilters: jest.fn(),
      setSqlOrderBy,
      setPreviousTableUrls: jest.fn(),
    })

    render(
      <TableView<TestRow>
        title="Test Table"
        idFieldName="id"
        columns={[
          { header: 'Name', accessorKey: 'name' },
          { header: 'Id', accessorKey: 'id' },
        ]}
        visibleColumns={{ name: true, id: true }}
        data={[
          {
            id: '1',
            name: 'Alpha',
            full_count: 1,
          },
        ]}
        url="test"
        isFetching={false}
        defaultSorting={[{ id: 'name', desc: false }]}
        serverSidePagination={true}
      />
    )

    await waitFor(() => {
      expect(setSqlOrderBy).toHaveBeenCalledWith([{ id: 'name', desc: false }])
    })
  })

  it('stores table state outside the URL and navigates with a short state id', async () => {
    render(
      <TableView<TestRow>
        title="Test Table"
        idFieldName="id"
        columns={[
          { header: 'Name', accessorKey: 'name' },
          { header: 'Id', accessorKey: 'id' },
        ]}
        visibleColumns={{ name: true, id: true }}
        data={[
          {
            id: '1',
            name: 'Alpha',
            full_count: 1,
          },
        ]}
        url="test"
        isFetching={false}
      />
    )

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalled()
    })

    const navigatedUrl = mockNavigate.mock.calls
      .map(call => call[0])
      .find((value): value is string => typeof value === 'string' && value.startsWith('/table?tableState='))

    expect(navigatedUrl).toBeDefined()
    expect(navigatedUrl).not.toContain('columnfilters=')
    expect(navigatedUrl).not.toContain('sorting=')
    expect(navigatedUrl).not.toContain('pagination=')

    const stateId = new URLSearchParams(navigatedUrl?.split('?')[1]).get('tableState')
    expect(stateId).toBeTruthy()
    expect(window.sessionStorage.getItem(`nowdatabase-table-state:${stateId}`)).toBeTruthy()
  })

  it('restores table state from a short URL without overwriting it with defaults first', async () => {
    const setSqlColumnFilters = jest.fn()
    const setSqlOrderBy = jest.fn()
    const setSqlLimit = jest.fn()
    const setSqlOffset = jest.fn()
    const storedState = {
      columnfilters: [{ id: 'name', value: 'Alpha' }],
      sorting: [{ id: 'name', desc: true }],
      pagination: { pageIndex: 2, pageSize: 50 },
    }

    mockLocationSearch = '?tableState=stored-state'
    window.sessionStorage.setItem('nowdatabase-table-state:stored-state', JSON.stringify(storedState))
    mockUsePageContext.mockReturnValue({
      editRights: {},
      idList: [],
      idFieldName: 'id',
      viewName: 'test',
      previousTableUrls: [],
      createTitle: () => '',
      createSubtitle: () => '',
      sqlLimit: 25,
      sqlOffset: 0,
      sqlColumnFilters: [],
      sqlOrderBy: [],
      setIdList: jest.fn(),
      setSqlLimit,
      setSqlOffset,
      setSqlColumnFilters,
      setSqlOrderBy,
      setPreviousTableUrls: jest.fn(),
    })

    render(
      <TableView<TestRow>
        title="Test Table"
        idFieldName="id"
        columns={[
          { header: 'Name', accessorKey: 'name' },
          { header: 'Id', accessorKey: 'id' },
        ]}
        visibleColumns={{ name: true, id: true }}
        data={[
          {
            id: '1',
            name: 'Alpha',
            full_count: 1,
          },
        ]}
        url="test"
        isFetching={false}
        serverSidePagination={true}
      />
    )

    await waitFor(() => {
      expect(setSqlColumnFilters).toHaveBeenLastCalledWith(storedState.columnfilters)
      expect(setSqlOrderBy).toHaveBeenLastCalledWith(storedState.sorting)
      expect(setSqlLimit).toHaveBeenLastCalledWith(50)
      expect(setSqlOffset).toHaveBeenLastCalledWith(100)
    })

    expect(JSON.parse(window.sessionStorage.getItem('nowdatabase-table-state:stored-state') ?? '{}')).toEqual(
      storedState
    )
  })

  it('preserves page size when server-side filters or sorting reset pagination', async () => {
    render(
      <TableView<TestRow>
        title="Test Table"
        idFieldName="id"
        columns={[
          { header: 'Name', accessorKey: 'name' },
          { header: 'Id', accessorKey: 'id' },
        ]}
        visibleColumns={{ name: true, id: true }}
        data={[{ id: '1', name: 'Alpha', full_count: 1 }]}
        url="test"
        isFetching={false}
        serverSidePagination={true}
      />
    )

    await waitFor(() => {
      expect(lastMaterialReactTableOptions?.state?.pagination).toEqual({ pageIndex: 0, pageSize: 50 })
    })

    act(() => {
      lastMaterialReactTableOptions?.onPaginationChange?.({ pageIndex: 2, pageSize: 5 })
    })

    expect(lastMaterialReactTableOptions?.state?.pagination).toEqual({ pageIndex: 2, pageSize: 5 })

    act(() => {
      lastMaterialReactTableOptions?.onSortingChange?.([{ id: 'name', desc: false }])
    })

    await waitFor(() => {
      expect(lastMaterialReactTableOptions?.state?.pagination).toEqual({ pageIndex: 0, pageSize: 5 })
    })

    act(() => {
      lastMaterialReactTableOptions?.onPaginationChange?.({ pageIndex: 1, pageSize: 5 })
    })

    act(() => {
      lastMaterialReactTableOptions?.onColumnFiltersChange?.([{ id: 'name', value: 'Alpha' }])
    })

    await waitFor(() => {
      expect(lastMaterialReactTableOptions?.state?.pagination).toEqual({ pageIndex: 0, pageSize: 5 })
    })
  })

  it('updates visible rows when page size or page index changes', async () => {
    const data = Array.from({ length: 10 }, (_, index) => ({
      id: String(index + 1),
      name: `Item ${index + 1}`,
      full_count: 10,
    }))
    mockLocationSearch = `?pagination=${encodeURIComponent(JSON.stringify({ pageIndex: 0, pageSize: 5 }))}`

    render(
      <TableView<TestRow>
        title="Test Table"
        idFieldName="id"
        columns={[{ header: 'Name', accessorKey: 'name' }]}
        visibleColumns={{ name: true }}
        data={data}
        url="test"
        isFetching={false}
        serverSidePagination
      />
    )

    await waitFor(() => {
      expect(screen.getAllByTestId(/^table-row-/)).toHaveLength(5)
      expect(screen.getByTestId('table-row-1')).toBeTruthy()
      expect(screen.getByTestId('table-row-5')).toBeTruthy()
      expect(screen.queryByTestId('table-row-6')).toBeNull()
    })

    act(() => {
      lastMaterialReactTableOptions?.onPaginationChange?.({ pageIndex: 0, pageSize: 10 })
    })

    await waitFor(() => {
      expect(screen.getAllByTestId(/^table-row-/)).toHaveLength(10)
      expect(screen.getByTestId('table-row-10')).toBeTruthy()
    })

    act(() => {
      lastMaterialReactTableOptions?.onPaginationChange?.({ pageIndex: 1, pageSize: 5 })
    })

    await waitFor(() => {
      expect(screen.getAllByTestId(/^table-row-/)).toHaveLength(5)
      expect(screen.getByTestId('table-row-6')).toBeTruthy()
      expect(screen.getByTestId('table-row-10')).toBeTruthy()
      expect(screen.queryByTestId('table-row-1')).toBeNull()
    })
  })

  it('copies range filter values before forwarding them to the page context', async () => {
    const setSqlColumnFilters = jest.fn((filters: Array<{ id: string; value: unknown }>) => {
      const forwardedValue = filters[0]?.value
      if (Array.isArray(forwardedValue)) Object.freeze(forwardedValue)
    })
    mockUsePageContext.mockReturnValue({
      editRights: {},
      idList: [],
      idFieldName: 'id',
      viewName: 'test',
      previousTableUrls: [],
      createTitle: () => '',
      createSubtitle: () => '',
      sqlLimit: 25,
      sqlOffset: 0,
      sqlColumnFilters: [],
      sqlOrderBy: [],
      setIdList: jest.fn(),
      setSqlLimit: jest.fn(),
      setSqlOffset: jest.fn(),
      setSqlColumnFilters,
      setSqlOrderBy: jest.fn(),
      setPreviousTableUrls: jest.fn(),
    })

    render(
      <TableView<TestRow>
        title="Test Table"
        idFieldName="id"
        columns={[{ header: 'Max age', accessorKey: 'maxAge', filterVariant: 'range' }]}
        visibleColumns={{ maxAge: true }}
        data={[]}
        url="test"
        isFetching={false}
        serverSidePagination={true}
      />
    )

    const sourceRange = [1, 10]
    act(() => {
      lastMaterialReactTableOptions?.onColumnFiltersChange?.([{ id: 'maxAge', value: sourceRange }])
    })

    await waitFor(() => {
      expect(setSqlColumnFilters).toHaveBeenLastCalledWith([{ id: 'maxAge', value: [1, 10] }])
    })

    const forwardedValue = setSqlColumnFilters.mock.lastCall?.[0][0]?.value
    expect(forwardedValue).not.toBe(sourceRange)
    expect(Array.isArray(forwardedValue) && Object.isFrozen(forwardedValue)).toBe(true)
    expect(() => {
      sourceRange[0] = 5
    }).not.toThrow()
    expect(sourceRange).toEqual([5, 10])
    expect(forwardedValue).toEqual([1, 10])
  })

  it('restores persisted column filters for normal table visits', async () => {
    const setSqlColumnFilters = jest.fn()
    const persistedFilters = [{ id: 'name', value: 'Alpha' }]

    window.localStorage.setItem('nowdatabase-table-columnfilters:test', JSON.stringify(persistedFilters))
    mockUsePageContext.mockReturnValue({
      editRights: {},
      idList: [],
      idFieldName: 'id',
      viewName: 'test',
      previousTableUrls: [],
      createTitle: () => '',
      createSubtitle: () => '',
      sqlLimit: 25,
      sqlOffset: 0,
      sqlColumnFilters: [],
      sqlOrderBy: [],
      setIdList: jest.fn(),
      setSqlLimit: jest.fn(),
      setSqlOffset: jest.fn(),
      setSqlColumnFilters,
      setSqlOrderBy: jest.fn(),
      setPreviousTableUrls: jest.fn(),
    })

    render(
      <TableView<TestRow>
        title="Test Table"
        idFieldName="id"
        columns={[
          { header: 'Name', accessorKey: 'name' },
          { header: 'Id', accessorKey: 'id' },
        ]}
        visibleColumns={{ name: true, id: true }}
        data={[
          {
            id: '1',
            name: 'Alpha',
            full_count: 1,
          },
        ]}
        url="test"
        isFetching={false}
        serverSidePagination={true}
      />
    )

    await waitFor(() => {
      expect(setSqlColumnFilters).toHaveBeenLastCalledWith(persistedFilters)
    })
  })

  it('restores persisted column visibility with persisted column filters', async () => {
    const setSqlColumnFilters = jest.fn()
    const persistedPreferences = {
      columnfilters: [{ id: 'basin', value: 'Basin A' }],
      columnVisibility: { id: true, name: true, basin: false },
    }

    window.localStorage.setItem('nowdatabase-table-columnfilters:test', JSON.stringify(persistedPreferences))
    mockUsePageContext.mockReturnValue({
      editRights: {},
      idList: [],
      idFieldName: 'id',
      viewName: 'test',
      previousTableUrls: [],
      createTitle: () => '',
      createSubtitle: () => '',
      sqlLimit: 25,
      sqlOffset: 0,
      sqlColumnFilters: [],
      sqlOrderBy: [],
      setIdList: jest.fn(),
      setSqlLimit: jest.fn(),
      setSqlOffset: jest.fn(),
      setSqlColumnFilters,
      setSqlOrderBy: jest.fn(),
      setPreviousTableUrls: jest.fn(),
    })

    render(
      <TableView<TestRow>
        title="Test Table"
        idFieldName="id"
        columns={[
          { header: 'Name', accessorKey: 'name' },
          { header: 'Id', accessorKey: 'id' },
          { header: 'Basin', accessorKey: 'basin' },
        ]}
        visibleColumns={{ name: true, id: true, basin: false }}
        data={[
          {
            id: '1',
            name: 'Alpha',
            basin: 'Basin A',
            full_count: 1,
          },
        ]}
        url="test"
        isFetching={false}
        serverSidePagination={true}
      />
    )

    await waitFor(() => {
      expect(setSqlColumnFilters).toHaveBeenLastCalledWith(persistedPreferences.columnfilters)
      expect(lastMaterialReactTableOptions?.state?.columnVisibility).toEqual({
        id: true,
        name: true,
        basin: true,
      })
    })
  })

  it('persists changed column filters and column visibility for later table visits', async () => {
    render(
      <TableView<TestRow>
        title="Test Table"
        idFieldName="id"
        columns={[
          { header: 'Name', accessorKey: 'name' },
          { header: 'Id', accessorKey: 'id' },
          { header: 'Basin', accessorKey: 'basin' },
        ]}
        visibleColumns={{ name: true, id: true, basin: false }}
        data={[
          {
            id: '1',
            name: 'Alpha',
            basin: 'Basin A',
            full_count: 1,
          },
        ]}
        url="test"
        isFetching={false}
      />
    )

    act(() => {
      lastMaterialReactTableOptions?.onColumnVisibilityChange?.({ name: true, id: true, basin: true })
      lastMaterialReactTableOptions?.onColumnFiltersChange?.([{ id: 'basin', value: 'Basin A' }])
    })

    await waitFor(() => {
      const storedValue: unknown = JSON.parse(
        window.localStorage.getItem('nowdatabase-table-columnfilters:test') ?? '{}'
      )
      expect(storedValue).toEqual({
        columnfilters: [{ id: 'basin', value: 'Basin A' }],
        columnVisibility: { name: true, id: true, basin: true },
      })
    })
  })

  it('shows help with multi-sort guidance for regular tables', () => {
    const { getByRole, getByText } = render(
      <TableView<TestRow>
        title="Test Table"
        idFieldName="id"
        columns={[
          { header: 'Name', accessorKey: 'name' },
          { header: 'Id', accessorKey: 'id' },
        ]}
        visibleColumns={{ name: true, id: true }}
        data={[
          {
            id: '1',
            name: 'Alpha',
            full_count: 1,
          },
        ]}
        url="test"
        isFetching={false}
      />
    )

    fireEvent.click(getByRole('button', { name: /table help/i }))

    expect(getByText(/Hold Shift while clicking column headers to apply multi-column sorting./i)).toBeTruthy()
    expect(getByText(/Export the current table data using the export menu/i)).toBeTruthy()
  })

  it('shows applicable help text on cross search tables', () => {
    const { getByRole, getByText, queryByText } = render(
      <TableView<TestRow>
        title="Cross Search"
        idFieldName="id"
        columns={[{ header: 'Name', accessorKey: 'name' }]}
        visibleColumns={{ name: true }}
        data={[{ id: '1', name: 'Alpha', full_count: 1 }]}
        url="occurrence"
        isFetching={false}
        isCrossSearchTable
        serverSidePagination
      />
    )

    fireEvent.click(getByRole('button', { name: /table help/i }))

    expect(getByText(/Click a column header to sort ascending\/descending by that column./i)).toBeTruthy()
    expect(getByText(/Filter rows using the column filter icons or quick search where available./i)).toBeTruthy()
    expect(getByText(/Use the column visibility menu to show or hide columns that matter to you./i)).toBeTruthy()
    expect(queryByText(/multi-column sorting/i)).toBeNull()
    expect(getByText(/Export the current table data using the export menu/i)).toBeTruthy()
  })
})
