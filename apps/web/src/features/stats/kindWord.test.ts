import { kindWord } from './kindWord';

const spot = (title: string, then: number, now: number) => ({
  topicId: title,
  title,
  subjectId: 'gcse-maths',
  then,
  now,
});
const subject = (name: string, change: number) => ({ name, change });

/** PL15: one true, kind thing for a parent to say, about the learning and never the amount. */
describe('Something kind to say', () => {
  it('names the topic that has come on most, even while it is still a weak spot', () => {
    expect(
      kindWord({
        weakSpots: [spot('Surds', 20, 35), spot('Bounds', 10, 40), spot('Vectors', 30, 25)],
        subjects: [subject('Maths', 12)],
      }),
    ).toEqual({
      fact: 'Bounds has gone from 10% to 40% in 4 weeks.',
      say: '“I saw Bounds is starting to click. What helped?”',
    });
  });

  it('falls back to the subject that has come on most', () => {
    expect(
      kindWord({
        weakSpots: [spot('Surds', 20, 20)],
        subjects: [subject('Maths', 3), subject('Physics', 9)],
      }),
    ).toEqual({
      fact: 'Physics is up 9 points in 4 weeks.',
      say: '“Physics is coming on. What’s the best bit at the moment?”',
    });
  });

  it('says nothing at all when nothing has risen, rather than hint at a drop', () => {
    expect(
      kindWord({ weakSpots: [spot('Surds', 20, 15)], subjects: [subject('Maths', 0)] }),
    ).toBeNull();
    expect(kindWord({ weakSpots: [], subjects: [] })).toBeNull();
  });
});
