import { beforeEach, beforeAll, afterAll, describe, it, expect } from '@jest/globals'
import { LocalityDetailsType, SpeciesDetailsType } from '../../../../frontend/src/shared/types'
import { LogRow } from '../../services/write/writeOperations/types'
import { newSpeciesBasis, newSpeciesWithoutRequiredFields } from './data'
import { login, logout, resetDatabase, send, testLogRows, resetDatabaseTimeout, noPermError } from '../utils'
import { pool } from '../../utils/db'
import { ValidationObject } from '../../../../frontend/src/shared/validators/validator'

let createdSpecies: SpeciesDetailsType | null = null

describe('Creating new species works', () => {
  beforeAll(async () => {
    await resetDatabase()
  }, resetDatabaseTimeout)
  beforeEach(async () => {
    await login()
  })
  afterAll(async () => {
    await pool.end()
  })

  it('Request succeeds and returns valid number id', async () => {
    const { body: resultBody } = await send<{ species_id: number }>('species', 'PUT', {
      species: { ...newSpeciesBasis, comment: 'species test' },
    })
    const { species_id: createdId } = resultBody

    expect(typeof createdId).toEqual('number') // `Invalid result returned on write: ${createdId}`

    const { body } = await send<SpeciesDetailsType>(`species/${createdId}`, 'GET')
    createdSpecies = body
  })

  it('Contains correct data', () => {
    const { species_name, now_ls } = createdSpecies!
    expect(species_name).toEqual(newSpeciesBasis.species_name) // 'Name is different'
    const locality = now_ls.find(ls => ls.now_loc.lid === 24750)
    expect(!!locality).toEqual(true) // 'Locality in locality-species not found'
  })

  it('Locality-species change was updated also to locality', async () => {
    const localityFound = createdSpecies!.now_ls.find(ls => ls.now_loc.loc_name.startsWith('Romany'))
    if (!localityFound) throw new Error('Locality was not found in now_ls')
    const speciesResult = await send<LocalityDetailsType>(`locality/24750`, 'GET')
    const update = speciesResult.body.now_lau.find(lau => lau.lid === 24750 && lau.lau_comment === 'species test')
    if (!update) throw new Error('Update not found')
    const logRows = update.updates
    const expectedLogRows: Partial<LogRow>[] = [
      {
        oldValue: null,
        value: '24750',
        type: 'add',
        column: 'lid',
        table: 'now_ls',
      },
    ]
    testLogRows(logRows, expectedLogRows, 2)
  })

  it('Species without required fields fails', async () => {
    const res = await send('species', 'PUT', {
      species: { ...newSpeciesWithoutRequiredFields, comment: 'species test' },
    })
    expect(res.status).toEqual(403)
  })

  it('Creation fails when Unique Identifier is missing', async () => {
    const { unique_identifier: identifier, ...speciesWithoutIdentifier } = newSpeciesBasis
    expect(identifier).toEqual('-')
    const res = await send<{ error: ValidationObject[] }>('species', 'PUT', {
      species: { ...speciesWithoutIdentifier, comment: 'species test' },
    })

    expect(res.status).toEqual(403)
    expect(res.body.error.some(error => error.name === 'Unique Identifier')).toBe(true)
  })

  it('Creation fails when Unique Identifier is empty', async () => {
    const res = await send<{ error: ValidationObject[] }>('species', 'PUT', {
      species: { ...newSpeciesBasis, unique_identifier: '', comment: 'species test' },
    })

    expect(res.status).toEqual(403)
    expect(res.body.error.some(error => error.name === 'Unique Identifier')).toBe(true)
  })

  it('Creation fails without reference', async () => {
    const speciesWithoutRef = { ...newSpeciesBasis, species_name: 'anotherspecies', references: [] }
    const resultNoRef = await send('species', 'PUT', {
      species: { ...speciesWithoutRef },
    })
    expect(resultNoRef.status).toEqual(403) // can't create species without a reference

    const speciesWithRef = { ...newSpeciesBasis, species_name: 'anotherspecies' }
    const resultWithRef = await send('species', 'PUT', {
      species: { ...speciesWithRef },
    })
    expect(resultWithRef.status).toEqual(200)
  })

  it('Creation fails for unauthenticated users and succeeds for EditRestricted users', async () => {
    logout()
    const newSpeciesBasis3 = { ...newSpeciesBasis, species_name: 'yetanotherspecies' }
    const resultNoAuth = await send('species', 'PUT', {
      species: { ...newSpeciesBasis3, comment: 'species test' },
    })
    expect(resultNoAuth.body).toEqual(noPermError)
    expect(resultNoAuth.status).toEqual(403)

    logout()
    await login('testEr', 'test')
    const resultEr = await send('species', 'PUT', {
      species: { ...newSpeciesBasis3, comment: 'species edit test' },
    })
    expect(resultEr.status).toEqual(200)
  })
})
