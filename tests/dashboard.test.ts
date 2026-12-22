import {strict as assert} from 'node:assert'
import test from 'node:test'

import {getDistractorPatterns, getOverview, getTopicStats} from '@/lib/dashboard'
import {type Db} from '@/lib/db'
import {answerChoices, attempts, questionTopics, questions, topics} from '@/lib/schema'

import {freshDb, makeUser, makeWorksheet, uid} from './support/db'

async function topic(db: Db, name: string) {
  const id = uid('topic')
  await db.insert(topics).values({
    id,
    slug: id,
    name,
    subjectRoot: 'sat-math',
    isLeaf: true,
  })
  return id
}

let ordinal = 0

async function answeredQuestion(db: Db, userId: string, worksheetId: string, topicIds: string[]) {
  const id = uid('q')
  await db.insert(questions).values({
    id,
    userId,
    worksheetId,
    ordinal: (ordinal += 1),
    promptText: 'If 3x + 7 = 25, what is the value of x?',
    questionType: 'multiple_choice',
    origin: 'extracted',
  })
  for (const topicId of topicIds) {
    await db.insert(questionTopics).values({questionId: id, topicId, assignedBy: 'ai'})
  }
  await db.insert(attempts).values({
    id: uid('attempt'),
    userId,
    questionId: id,
    outcome: 'wrong',
    source: 'markup',
  })
  return id
}

test('a question filed under two topics is still one attempt', async () => {
  const db = await freshDb()
  const userId = await makeUser(db)
  const worksheetId = await makeWorksheet(db, userId)

  const algebra = await topic(db, 'Linear equations')
  const wordProblems = await topic(db, 'Word problems')
  await answeredQuestion(db, userId, worksheetId, [algebra, wordProblems])

  const overview = await getOverview(db, userId)
  assert.equal(overview.attemptsLogged, 1)
  assert.equal(overview.questionsTracked, 1)

  const stats = await getTopicStats(db, userId)
  assert.equal(stats.length, 2)
  for (const row of stats) {
    assert.equal(row.correct + row.unsure + row.wrong, 1, `${row.topicName} counted twice`)
  }
})

test('totals track the questions actually answered', async () => {
  const db = await freshDb()
  const userId = await makeUser(db)
  const worksheetId = await makeWorksheet(db, userId)
  const algebra = await topic(db, 'Linear equations')

  await answeredQuestion(db, userId, worksheetId, [algebra])
  await answeredQuestion(db, userId, worksheetId, [algebra])
  await answeredQuestion(db, userId, worksheetId, [algebra])

  const overview = await getOverview(db, userId)
  assert.equal(overview.attemptsLogged, 3)
  assert.equal(overview.questionsTracked, 3)

  const [stats] = await getTopicStats(db, userId)
  assert.equal(stats.wrong, 3)
})

test('the same wrong choice on the same question across worksheets counts as a repeat', async () => {
  const db = await freshDb()
  const userId = await makeUser(db)
  const first = await makeWorksheet(db, userId)
  const second = await makeWorksheet(db, userId)

  for (const worksheetId of [first, second]) {
    const questionId = uid('q')
    await db.insert(questions).values({
      id: questionId,
      userId,
      worksheetId,
      ordinal: 1,
      promptText: 'Simplify the ratio 18:24',
      questionType: 'multiple_choice',
      origin: 'extracted',
    })

    const [choice] = await db
      .insert(answerChoices)
      .values({questionId, label: 'A', text: '2:3'})
      .returning({id: answerChoices.id})

    await db.insert(attempts).values({
      id: uid('attempt'),
      userId,
      questionId,
      outcome: 'wrong',
      selectedChoiceId: choice.id,
      source: 'markup',
    })
  }

  const patterns = await getDistractorPatterns(db, userId)
  assert.equal(patterns.length, 1)
  assert.equal(patterns[0].timesChosen, 2)
  assert.equal(patterns[0].choiceLabel, 'A')
})
