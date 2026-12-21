import { useDetailContext } from '@/components/DetailView/Context/DetailContext'
import { SelectingTable } from '@/components/DetailView/common/SelectingTable'
import { ArrayFrame, HalfFrames } from '@/components/DetailView/common/tabLayoutHelpers'
import { NewSpeciesForm } from '@/components/common/NewSpeciesForm'
import { useGetAllSpeciesQuery } from '@/redux/speciesReducer'
import { EditDataType, LocalitySpeciesDetailsType, OccurrenceDetailsType, Species } from '@/shared/types'
import { skipToken } from '@reduxjs/toolkit/query'
import { MRT_ColumnDef } from 'material-react-table'
import { Link } from 'react-router-dom'
import { idStatusOptions, quantityOptions } from '../constants'

const toText = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === '' ? '-' : String(value)
const speciesColumns: MRT_ColumnDef<Species>[] = [
  {
    accessorKey: 'order_name',
    header: 'Order',
  },
  {
    accessorKey: 'family_name',
    header: 'Family',
  },
  {
    accessorKey: 'genus_name',
    header: 'Genus',
  },
  {
    accessorKey: 'species_name',
    header: 'Species',
  },
  {
    accessorKey: 'subclass_or_superorder_name',
    header: 'Subclass or Superorder',
  },
  {
    accessorKey: 'suborder_or_superfamily_name',
    header: 'Suborder or Superfamily',
  },
  {
    accessorKey: 'subfamily_name',
    header: 'Subfamily or Tribe',
  },
  {
    accessorKey: 'unique_identifier',
    header: 'Unique Identifier',
  },
  {
    accessorKey: 'taxonomic_status',
    header: 'Taxon status',
  },
]
export const OccurrenceCoreTab = ({
  clickableLocName = true,
  existingLocalitySpecies,
  showSpeciesEditButtons = true,
}: {
  clickableLocName?: boolean
  existingLocalitySpecies?: EditDataType<LocalitySpeciesDetailsType[]>
  showSpeciesEditButtons?: boolean
}) => {
  const { data, editData, setEditData, mode, textField, dropdown } = useDetailContext<OccurrenceDetailsType>()
  const { data: speciesQueryData, isError } = useGetAllSpeciesQuery(mode.read ? skipToken : undefined)

  const existingOccurrenceSpeciesIds = (existingLocalitySpecies ?? []).map(ls => ls.species_id)

  const locNameArray = clickableLocName
    ? [
        'Locality',
        <Link key={`locality-${data.lid}`} to={`/locality/${data.lid}`}>
          {toText(data.loc_name)}
        </Link>,
      ]
    : ['Locality', toText(data.loc_name)]

  return (
    <>
      <HalfFrames>
        {[
          <ArrayFrame
            key="identification"
            title="Identification"
            array={[
              locNameArray,
              !mode.read && showSpeciesEditButtons
                ? [
                    '',
                    <NewSpeciesForm
                      key={'new-species-form'}
                      existingLocalitySpecies={existingLocalitySpecies}
                      afterTaxonomyCheck={(convertedSpecies: EditDataType<Species>) => {
                        setEditData({
                          ...editData,
                          species_id: undefined,
                          order_name: convertedSpecies.order_name ?? '',
                          family_name: convertedSpecies.family_name ?? '',
                          genus_name: convertedSpecies.genus_name ?? '',
                          species_name: convertedSpecies.species_name ?? '',
                          subclass_or_superorder_name: convertedSpecies.subclass_or_superorder_name,
                          suborder_or_superfamily_name: convertedSpecies.suborder_or_superfamily_name,
                          subfamily_name: convertedSpecies.subfamily_name,
                          unique_identifier: convertedSpecies.unique_identifier,
                          taxonomic_status: convertedSpecies.taxonomic_status,
                          sp_comment: convertedSpecies.sp_comment,
                          sp_author: convertedSpecies.sp_author,
                        })
                      }}
                    />,
                  ]
                : [],
              !mode.read && showSpeciesEditButtons
                ? [
                    '',
                    <SelectingTable
                      key={'selecting-table'}
                      buttonText="Select Species"
                      closeOnSelect={true}
                      data={speciesQueryData?.filter(
                        species => !existingOccurrenceSpeciesIds.includes(species.species_id)
                      )}
                      title="Species"
                      isError={isError}
                      columns={speciesColumns}
                      fieldName="species_id"
                      idFieldName="species_id"
                      useObject
                      editingAction={(newSpecies: Species) => {
                        setEditData({
                          ...editData,
                          species_id: newSpecies.species_id,
                          order_name: newSpecies.order_name ?? '',
                          family_name: newSpecies.family_name ?? '',
                          genus_name: newSpecies.genus_name ?? '',
                          species_name: newSpecies.species_name ?? '',
                          subclass_or_superorder_name: newSpecies.subclass_or_superorder_name,
                          suborder_or_superfamily_name: newSpecies.suborder_or_superfamily_name,
                          subfamily_name: newSpecies.subfamily_name,
                          unique_identifier: newSpecies.unique_identifier,
                          taxonomic_status: newSpecies.taxonomic_status,
                          sp_comment: newSpecies.sp_comment,
                          sp_author: newSpecies.sp_author,
                        })
                      }}
                    />,
                  ]
                : [],
              ['Order', editData.order_name],
              ['Family', editData.family_name],
              ['Genus', editData.genus_name],
              ['Species', editData.species_name],
              ['Unique Identifier', toText(editData.unique_identifier)],
              ['ID status', dropdown('id_status', idStatusOptions, 'ID status')],
              ['Additional Information', textField('orig_entry', { type: 'text' })],
              ['Source name', textField('source_name', { type: 'text' })],
            ]}
          />,
          <ArrayFrame
            key="counts"
            title="Occurrence counts"
            array={[
              ['NISP', textField('nis', { type: 'number', integerOnly: true, min: 1 })],
              ['Percent', textField('pct', { type: 'number' })],
              ['Quadrate', textField('quad', { type: 'number', integerOnly: true, min: 1 })],
              ['MNI', textField('mni', { type: 'number', integerOnly: true, min: 1 })],
              ['Quantity', dropdown('qua', quantityOptions, 'Quantity')],
            ]}
          />,
        ]}
      </HalfFrames>
      <ArrayFrame
        array={[['Body Mass (g)', textField('body_mass', { type: 'number', integerOnly: true, min: 1 })]]}
        title="Size"
      />
    </>
  )
}
