import { Box, Button, Stack } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { useDetailContext } from './Context/DetailContext'
import { useLocation, useNavigate } from 'react-router-dom'
import { usePageContext } from '../Page'

export const DetailBrowser = <T extends object>({ isCrossSearch = false }: { isCrossSearch: boolean }) => {
  const { data, mode } = useDetailContext<T>()
  const navigate = useNavigate()
  const location = useLocation()
  const { idList, idFieldName, viewName, createTitle, createSubtitle } = usePageContext<T>()
  const idListExists = idList?.length > 0

  let currentIndex = -1
  if (isCrossSearch) {
    // temporary hack to make DetailBrowser work for Occurrences (since they do not have a single ID field)
    currentIndex = idList.indexOf(
      `${String((data as { [key: string]: unknown })['lid'])}/${String((data as { [key: string]: unknown })['species_id'])}`
    )
  } else {
    currentIndex = idList.indexOf(String((data as { [key: string]: unknown })[idFieldName]))
  }

  const nextIndex = currentIndex + 1
  const previousIndex = currentIndex - 1
  const style = {
    width: '100%',
    marginLeft: '0em',
    overflow: 'hidden',
    whiteSpace: 'pre-wrap',
    textOverflow: 'ellipsis',
    position: 'relative',
    textAlign: 'left',
    fontSize: '2.3em',
  }
  const getTitleText = () => {
    if (mode.read) {
      return `${createTitle(data)}`
    } else if (mode.new) {
      return `Creating new ${viewName}`
    }
    return `${createTitle(data)}`
  }

  const getSubtitleText = () => {
    if (mode.read) {
      return `${createSubtitle(data)}`
    } else if (mode.new) {
      return ''
    }
    return `${createSubtitle(data)}`
  }
  const search = location.search

  let previousRoute = ''
  let nextRoute = ''
  if (idListExists && previousIndex >= 0) {
    if (isCrossSearch) {
      const previousIdParts = idList[previousIndex].split('/')
      previousRoute = `/${viewName}/${encodeURIComponent(previousIdParts[0])}/${encodeURIComponent(previousIdParts[1])}${search}`
    } else {
      previousRoute = `/${viewName}/${encodeURIComponent(idList[previousIndex])}${search}`
    }
  }
  if (idListExists && nextIndex < idList.length) {
    if (isCrossSearch) {
      const nextIdParts = idList[nextIndex].split('/')
      nextRoute = `/${viewName}/${encodeURIComponent(nextIdParts[0])}/${encodeURIComponent(nextIdParts[1])}${search}`
    } else {
      nextRoute = `/${viewName}/${encodeURIComponent(idList[nextIndex])}${search}`
    }
  }

  return (
    <Box
      sx={{
        alignItems: 'left',
        justifyContent: 'space-between',
        height: '100%',
        display: 'flex',
        gap: '1em',
      }}
    >
      <Stack sx={{ gap: '0.5em', width: '85%' }}>
        <Box sx={style}>{getTitleText()}</Box>
        <Box sx={{ ...style, fontSize: '1.2em' }}>{getSubtitleText()}</Box>
      </Stack>
      {idListExists && mode.read && (
        <div>
          {previousRoute && (
            <Button onClick={() => navigate(previousRoute)}>
              <ArrowBackIcon />
            </Button>
          )}
          {`${currentIndex + 1} of ${idList.length}`}
          {nextRoute && (
            <Button onClick={() => navigate(nextRoute)}>
              <ArrowForwardIcon />
            </Button>
          )}
        </div>
      )}
    </Box>
  )
}
