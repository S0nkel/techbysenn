import assert from 'node:assert/strict'
import {test} from 'node:test'
import {fieldsForPublish, filterEntries, hasCheck, hasText, toEntries, toSlug, videoPlatform} from '../src/logic/article.ts'

const now = Date.parse('2027-01-10T12:00:00Z')

test('status: concept, ingepland, online en gewijzigd', () => {
  const entries = toEntries(
    [
      {_id: 'drafts.a'},
      {_id: 'b', publishAt: '2027-01-11T08:00:00Z'},
      {_id: 'c', publishAt: '2027-01-09T08:00:00Z'},
      {_id: 'drafts.c', publishAt: '2027-01-20T08:00:00Z'},
      {_id: 'd', publishAt: '2027-01-15T08:00:00Z'},
      {_id: 'versions.x.a'},
    ],
    now,
  )
  assert.deepEqual(entries.map((e) => [e.id, e.status, e.changed]), [
    ['a', 'concept', false], ['b', 'ingepland', false], ['c', 'online', true], ['d', 'ingepland', false],
  ])
  assert.deepEqual(filterEntries(entries, 'concepten').map((e) => e.id), ['a'])
  assert.deepEqual(filterEntries(entries, 'ingepland').map((e) => e.id), ['b', 'd'])
  assert.equal(filterEntries(entries, 'alles').length, 4)
})

test('publiceren vult de datum in en onthoudt oude links', () => {
  const date = new Date('2027-01-10T12:00:00Z')
  const first = fieldsForPublish({_id: 'drafts.a', slug: {current: 'one'}}, null, date)
  assert.deepEqual(first, {publishAt: date.toISOString(), lastSlug: 'one', previousSlugs: []})
  const second = fieldsForPublish({_id: 'drafts.a', ...first, slug: {current: 'two'}})
  assert.deepEqual(second.previousSlugs, ['one'])
  assert.equal(second.publishAt, first.publishAt)
  assert.equal('updatedAt' in second, false)
  const later = new Date('2027-02-01T12:00:00Z')
  assert.equal(fieldsForPublish({_id: 'drafts.a', ...first}, {_id: 'a', ...first}, later).updatedAt, later.toISOString())
  // Nog ingepland: dan is het geen wijziging voor de lezer.
  assert.equal('updatedAt' in fieldsForPublish({_id: 'drafts.a'}, {_id: 'a', publishAt: '2027-03-01T12:00:00Z'}, later), false)
  // Terug naar de eerste link: die mag niet naar zichzelf doorsturen.
  assert.deepEqual(fieldsForPublish({_id: 'drafts.a', ...second, slug: {current: 'one'}}).previousSlugs, ['two'])
})

test('link uit de titel', () => {
  assert.equal(toSlug('Update Your iPhone Now!'), 'update-your-iphone-now')
  assert.equal(toSlug("Apple’s café & iOS 27.3.1"), 'apples-cafe-and-ios-27-3-1')
})

test('[CHECK] wordt overal gevonden, ook half vet', () => {
  assert.ok(hasCheck({cover: {alt: 'x [check]'}}))
  assert.ok(hasCheck({body: [{_type: 'block', children: [{_type: 'span', text: 'a [CH'}, {_type: 'span', text: 'ECK] b'}]}]}))
  assert.ok(!hasCheck({title: 'Check your settings'}))
})

test('een lege tekst telt niet als tekst', () => {
  assert.ok(!hasText([{_type: 'block', children: [{text: '  '}]}, {_type: 'divider'}]))
  assert.ok(hasText([{_type: 'block', children: [{text: 'Hi'}]}]))
})

test('alleen echte links naar YouTube en TikTok', () => {
  assert.equal(videoPlatform('https://youtu.be/abc'), 'youtube')
  assert.equal(videoPlatform('https://vm.tiktok.com/abc'), 'tiktok')
  assert.equal(videoPlatform('https://youtube.com.evil.example/abc'), undefined)
  assert.equal(videoPlatform('nope'), undefined)
})
