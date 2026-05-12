import React from 'react'
import renderer from 'react-test-renderer'
import { MultipleSelectionPanel } from 'browser/main/NoteList/MultipleSelectionPanel'

const notes = [
  { key: 'note-1', title: 'First note' },
  { key: 'note-2', title: 'Second note' },
  { key: 'note-3', title: 'Third note' }
]

const noop = jest.fn()

it('MultipleSelectionPanel renders selected note actions', () => {
  const panel = renderer.create(
    <MultipleSelectionPanel
      selectedNotes={notes}
      isTrashedView={false}
      onDelete={noop}
      onPin={noop}
      onRestore={noop}
      onStar={noop}
      onUnpin={noop}
      onUnstar={noop}
    />
  )

  expect(panel.toJSON()).toMatchSnapshot()
})

it('MultipleSelectionPanel renders restore actions in the trash view', () => {
  const panel = renderer.create(
    <MultipleSelectionPanel
      selectedNotes={notes}
      isTrashedView
      onDelete={noop}
      onPin={noop}
      onRestore={noop}
      onStar={noop}
      onUnpin={noop}
      onUnstar={noop}
    />
  )

  expect(panel.toJSON()).toMatchSnapshot()
})

it('MultipleSelectionPanel stays hidden for a single selected note', () => {
  const panel = renderer.create(
    <MultipleSelectionPanel
      selectedNotes={[notes[0]]}
      isTrashedView={false}
      onDelete={noop}
      onPin={noop}
      onRestore={noop}
      onStar={noop}
      onUnpin={noop}
      onUnstar={noop}
    />
  )

  expect(panel.toJSON()).toBeNull()
})
