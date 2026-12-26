import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {FieldTree} from '@angular/forms/signals'
import type {Idea} from '@alexandria/common/idea-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildIdeaProblem} from '../../../shared/testing/build-idea-problem'
import {MergePickerComponent} from './merge-picker.component'

interface Row {
  idea: Idea
  note: string | null
  refused: boolean
}

interface MergePicker {
  searchForm: FieldTree<{search: string}>
  groups: Signal<{heading: string | null; rows: Row[]}[]>
  marked: Signal<Row | null>
  status: Signal<string>
}

const COLD_TEA = buildIdeaProblem({id: 'cold-tea', title: 'Tea gets cold'})
const KETTLE = buildIdea({id: 'kettle', title: 'Kettle', problems: [COLD_TEA]})
const TEAPOT = buildIdea({
  id: 'teapot',
  title: 'Teapot',
  coreStatement: 'Stays warm like a kettle',
  problems: [COLD_TEA]
})
const TRAVEL_KETTLE = buildIdea({id: 'travel', title: 'Travel kettle'})
const CUP = buildIdea({id: 'cup', title: 'Cup'})
const GRADUATED = buildIdea({
  id: 'graduated',
  title: 'A kettle that is done',
  stage: 'graduated'
})

describe('MergePickerComponent', () => {
  let fixture: ComponentFixture<MergePickerComponent>
  let picker: MergePicker

  beforeEach(() => {
    fixture = TestBed.createComponent(MergePickerComponent)
    show([GRADUATED, TEAPOT, TRAVEL_KETTLE, KETTLE, CUP])
    fixture.componentRef.setInput('originals', [KETTLE])
    fixture.componentRef.setInput('error', null)
    fixture.componentRef.setInput('announcement', 'Cup left out')
    picker = fixture.componentInstance as unknown as MergePicker
  })

  function show(ideas: Idea[]): void {
    fixture.componentRef.setInput('ideas', ideas)
  }

  function search(text: string): void {
    picker.searchForm.search().value.set(text)
  }

  function listTitles(): (string | string[] | null)[][] {
    return picker
      .groups()
      .map(({heading, rows}) => [heading, rows.map(({idea}) => idea.title)])
  }

  it('offers the likely Ideas first and the others by Title, without those that can not be merged', () => {
    expect(listTitles()).toEqual([
      ['Likely to belong together', ['Teapot']],
      ['Other Ideas', ['Cup', 'Travel kettle']]
    ])
    expect(picker.groups()[0]?.rows[0]?.note).toBe(
      'Shares the Problem “Tea gets cold”'
    )
  })

  it('names the only group by what can be done when no Idea is likely', () => {
    show([KETTLE, CUP])

    expect(listTitles()).toEqual([['Ideas you can merge', ['Cup']]])

    show([KETTLE])
    expect(listTitles()).toEqual([['Ideas you can merge', []]])
  })

  it('finds by Title before Core Statement, and last those that can not be added, with the reason', () => {
    search('kettle')

    expect(
      picker
        .groups()
        .flatMap(({rows}) => rows)
        .map(({idea, note}) => [idea.title, note])
    ).toEqual([
      ['Travel kettle', null],
      ['Teapot', null],
      ['A kettle that is done', 'Graduated, so it can’t be merged'],
      ['Kettle', 'Already in this Merge']
    ])
  })

  it('marks the first Idea that Enter can add, and none otherwise', () => {
    expect(picker.marked()).toBeNull()

    search('kettle')
    expect(picker.marked()?.idea).toBe(TRAVEL_KETTLE)

    search('is done')
    expect(picker.marked()).toBeNull()
  })

  it('tells how many were found, and what was chosen once the search is empty', () => {
    search('kettle')
    expect(picker.status()).toBe('4 found')

    search('')
    expect(picker.status()).toBe('Cup left out')
  })
})
