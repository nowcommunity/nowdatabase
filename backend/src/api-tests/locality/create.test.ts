import { beforeEach, beforeAll, afterAll, describe, it, expect } from '@jest/globals'
import { Locality, LocalityDetailsType, SpeciesDetailsType } from '../../../../frontend/src/shared/types'
import { LogRow } from '../../services/write/writeOperations/types'
import { ValidationObject } from '../../../../frontend/src/shared/validators/validator'
import {
  invalidEstimateTempCreateLocality,
  invalidPollenCreateLocality,
  invalidPollenTotalCreateLocality,
  newLocalityBasis,
} from './data'
import { login, logout, resetDatabase, send, testLogRows, resetDatabaseTimeout, noPermError } from '../utils'
import { pool } from '../../utils/db'

let createdLocality: LocalityDetailsType | null = null

describe('Creating new locality works', () => {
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
    const { body: resultBody } = await send<{ id: number }>('locality', 'PUT', { locality: newLocalityBasis })
    const { id: createdId } = resultBody

    expect(typeof createdId).toEqual('number') // `Invalid result returned on write: ${createdId}`)

    const { body } = await send<LocalityDetailsType>(`locality/${createdId}`, 'GET')
    expect(body).not.toEqual({})
    createdLocality = body
  })

  it('Includes display values for basis for age time units', () => {
    expect(createdLocality?.bfa_min_time_unit?.tu_name).toEqual(newLocalityBasis.bfa_min)
    expect(createdLocality?.bfa_min_time_unit?.tu_display_name).toEqual('Bahean')

    expect(createdLocality?.bfa_max_time_unit?.tu_name).toEqual(newLocalityBasis.bfa_max)
    expect(createdLocality?.bfa_max_time_unit?.tu_display_name).toEqual('Bahean')
  })

  it('Contains correct data', () => {
    const { loc_name, now_ls, stone_tool_cut_marks_on_bones, bipedal_footprints, stone_tool_technology } =
      createdLocality!
    expect(loc_name).toEqual(newLocalityBasis.loc_name) //'Name is different'
    expect(stone_tool_cut_marks_on_bones).toEqual(true) //'Stone tool cut marks on bones is different'
    expect(bipedal_footprints).toEqual(false) //'Bipedal footprints is different'
    expect(stone_tool_technology).toEqual(false) //'Stone tool technology is different'
    const newSpecies = now_ls.find(ls => ls.com_species.species_name === 'Newspecies')
    expect(!!newSpecies).toEqual(true) // 'New species not found'
    const oldSpecies = now_ls.find(ls => ls.species_id === 21052 && ls.lid === createdLocality!.lid)
    expect(!!oldSpecies).toEqual(true) // 'Old species not found'
  })

  it('Locality list exposes synonym data for filtering', async () => {
    const { body } = await send<Locality[]>('locality/all', 'GET')
    const created = body.find(locality => locality.lid === createdLocality!.lid)

    expect(created).toBeDefined()
    expect(created!.has_synonym).toEqual(true)
    expect(created!.synonyms).toEqual(expect.arrayContaining(['Shuijiazui', 'Bahe']))
  })

  it('Creation fails without permissions for unauthenticated users', async () => {
    logout()
    const resultNoPerm = await send('locality', 'PUT', {
      locality: { ...newLocalityBasis },
    })
    expect(resultNoPerm.body).toEqual(noPermError)
    expect(resultNoPerm.status).toEqual(403)
  })

  it('Creation succeeds for EditRestricted users within their projects', async () => {
    logout()
    await login('testEr', 'test')
    const resultEr = await send('locality', 'PUT', {
      locality: { ...newLocalityBasis },
    })
    expect(resultEr.status).toEqual(200)
  })

  it('Creation fails for EditRestricted users outside their projects', async () => {
    logout()
    await login('testEr', 'test')
    const resultEr = await send('locality', 'PUT', {
      locality: {
        ...newLocalityBasis,
        now_plr: [{ pid: 35, rowState: 'new' }],
      },
    })
    expect(resultEr.body).toEqual(noPermError)
    expect(resultEr.status).toEqual(403)
  })

  it('Creation fails without reference', async () => {
    const resultNoRef = await send('locality', 'PUT', {
      locality: { ...newLocalityBasis, references: [] },
    })
    expect(resultNoRef.status).toEqual(403) // can't create one without a reference

    const resultWithRef = await send('locality', 'PUT', {
      locality: { ...newLocalityBasis },
    })
    expect(resultWithRef.status).toEqual(200)
  })

  it('Creation fails with invalid pollen percentages', async () => {
    const { body, status } = await send<{ error: ValidationObject[] }>('locality', 'PUT', {
      locality: invalidPollenCreateLocality,
    })

    expect(status).toEqual(403)
    expect(body.error).toEqual(
      expect.arrayContaining([
        {
          name: 'Arboreal pollen (AP%)',
          error: 'Arboreal pollen (AP%) must be an integer value',
        },
      ])
    )
  })

  it('Creation fails when pollen total exceeds 100', async () => {
    const { body, status } = await send<{ error: ValidationObject[] }>('locality', 'PUT', {
      locality: invalidPollenTotalCreateLocality,
    })

    expect(status).toEqual(403)
    expect(body.error).toEqual(
      expect.arrayContaining([
        {
          name: 'Arboreal pollen (AP%)',
          error:
            'Combined Arboreal (AP%), Non-arboreal (NAP%), and Other pollen (OP%) must be less than or equal to 100',
        },
      ])
    )
  })

  it('Creation fails when estimate temperature is out of range', async () => {
    const { body, status } = await send<{ error: ValidationObject[] }>('locality', 'PUT', {
      locality: invalidEstimateTempCreateLocality,
    })

    expect(status).toEqual(403)
    expect(body.error).toEqual(
      expect.arrayContaining([
        {
          name: 'Estimated temperature',
          error: 'Estimated temperature must be between -999.9 and 999.9',
        },
      ])
    )
  })

  it('Creation fails when a new species has no unique identifier', async () => {
    const { body, status } = await send<{ error: ValidationObject[] }>('locality', 'PUT', {
      locality: {
        ...newLocalityBasis,
        now_ls: [{ rowState: 'new', com_species: { species_name: 'Newspecies' } }],
      },
    })

    expect(status).toEqual(403)
    expect(body.error).toEqual(
      expect.arrayContaining([
        {
          name: 'Unique Identifier',
          error: 'Unique Identifier must have a value.',
        },
      ])
    )
  })

  it('Species update also logged correctly', async () => {
    const speciesId = createdLocality!.now_ls.find(ls => ls.com_species.species_name === 'Newspecies')?.species_id
    const speciesResult = await send<SpeciesDetailsType>(`species/${speciesId}`, 'GET')
    const update = speciesResult.body.now_sau.find(update => update.sau_comment === 'new locality test update')
    if (!update) throw new Error('Species update not found')
    if (!speciesId) throw new Error('Species id not found')
    expect(update?.species_id).toEqual(speciesId) // 'Species update does not have correct id'
    const logRows = update.updates
    const expectedLogRows: Partial<LogRow>[] = [
      {
        oldValue: null,
        value: 'Newspecies',
        type: 'add',
        column: 'species_name',
        table: 'com_species',
      },
      {
        oldValue: null,
        value: 'new-locality-species',
        type: 'add',
        column: 'unique_identifier',
        table: 'com_species',
      },
      {
        oldValue: null,
        value: speciesId.toString(),
        type: 'add',
        column: 'species_id',
        table: 'com_species',
      },
      {
        oldValue: null,
        value: speciesId.toString(),
        type: 'add',
        column: 'species_id',
        table: 'now_ls',
      },
      {
        oldValue: null,
        value: createdLocality!.lid.toString(),
        type: 'add',
        column: 'lid',
        table: 'now_ls',
      },
    ]
    testLogRows(logRows, expectedLogRows, 5)
  })
})
