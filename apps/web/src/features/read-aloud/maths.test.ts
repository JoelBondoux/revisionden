import { itemSpeechText, mathsToSpeech, programToSpeech } from './maths';

describe('reading maths aloud', () => {
  it.each([
    ['x^2 + 3', 'x squared plus 3'],
    ['y³ - 1', 'y cubed minus 1'],
    ['Work out 8^(2/3).', 'Work out 8 to the power 2 over 3.'],
    ['2^5', '2 to the power 5'],
    ['Area = pi * 3^2', 'Area equals pi times 3 squared'],
    ['√49', 'the square root of 49'],
    ['3/4 of 20', '3 over 4 of 20'],
    ['6 × 7 ÷ 2', '6 times 7 divided by 2'],
    ['x ≤ 5 and y ≥ -2', 'x is less than or equal to 5 and y is greater than or equal to minus 2'],
    ['a < b > c', 'a is less than b is greater than c'],
    ['±4', 'plus or minus 4'],
    ['90°', '90 degrees'],
    ['28.27 cm^2', '28.27 square centimetres'],
    ['12 m^3', '12 cubic metres'],
    ['2πr', '2 pi r'],
    // Exactly the powers the screen raises (F9b, Codex review on #254).
    ['10^2.5', '10 to the power 2.5'],
    ['10^−3', '10 to the power minus 3'],
    ['10^-3', '10 to the power minus 3'],
    ['x^2y', 'x squared y'],
    ['e^(x^2)', 'e to the power x squared'],
    ['x^n + 1', 'x to the power n plus 1'],
    ['Press ^ to raise', 'Press ^ to raise'],
    ['x^(a+b)^2', 'x to the power (a plus b) squared'],
  ])('reads %s as "%s"', (text, spoken) => {
    expect(mathsToSpeech(text)).toBe(spoken);
  });

  it('leaves ordinary words and hyphens alone', () => {
    expect(mathsToSpeech('A well-known fact: the angles add up.')).toBe(
      'A well-known fact: the angles add up.',
    );
  });

  it('reads a multiple choice question with its options', () => {
    expect(
      itemSpeechText({
        id: 'i1',
        topicId: 't',
        topicTitle: 'T',
        draft: false,
        type: 'multiple_choice',
        prompt: 'Which is x^2 when x = 3?',
        options: ['6', '9'],
      }),
    ).toBe('Which is x squared when x equals 3? Option 1: 6. Option 2: 9.');
  });

  it('reads the options in the order they are shown (F22 shuffle)', () => {
    const item = {
      id: 'i1',
      topicId: 't',
      topicTitle: 'T',
      draft: false,
      type: 'multiple_choice' as const,
      prompt: 'Pick one',
      options: ['6', '9', '12'],
    };
    expect(itemSpeechText(item, [2, 0, 1])).toBe(
      'Pick one Option 1: 12. Option 2: 6. Option 3: 9.',
    );
  });

  it('reads the unit of a numeric question and the front of a flashcard', () => {
    const base = { id: 'i1', topicId: 't', topicTitle: 'T', draft: false } as const;
    expect(
      itemSpeechText({ ...base, type: 'numeric', prompt: 'Find the area.', unit: 'cm^2' }),
    ).toBe('Find the area. Answer in square centimetres.');
    expect(
      itemSpeechText({ ...base, type: 'flashcard', front: 'What is π?', back: 'About 3.14' }),
    ).toBe('What is pi?');
  });
});

// W29: program-tracing questions. A program is announced, then read line by line in words.
describe('reading a program aloud', () => {
  const code = [
    'total = 0',
    'for i = 1 to 3',
    '    if i != 2:',
    '        total = total + i',
    '',
    'print(total)',
  ].join('\n');

  it('announces the program and its length, then reads each line in words', () => {
    expect(programToSpeech(code)).toBe(
      'Program, 6 lines. Line 1: total equals 0. Line 2: for i equals 1 to 3. ' +
        'Line 3, indented: if i is not equal to 2. ' +
        'Line 4, indented twice: total equals total plus i. Line 5: blank. Line 6: print total.',
    );
  });

  it('reads comparisons and assignment arrows as words, not symbols', () => {
    expect(programToSpeech('x ← y * 2\nwhile x <= 10 and y == 3')).toBe(
      'Program, 2 lines. Line 1: x becomes y times 2. ' +
        'Line 2: while x is less than or equal to 10 and y is equal to 3.',
    );
  });

  it('says which language the program is in, as the screen does', () => {
    expect(programToSpeech('print(1)', 'pseudocode')).toBe(
      'Program (OCR pseudocode), 1 line. Line 1: print 1.',
    );
  });

  it('reads a Little Man Computer program without calling its label columns indentation', () => {
    expect(programToSpeech('loop    OUT\n        HLT', 'lmc')).toBe(
      'Little Man Computer program, 2 lines. Line 1: loop OUT. Line 2: HLT.',
    );
  });

  // W37: S5's SQL questions (#729). Layout is not meaning in SQL, `*` is "every column" and `%`
  // is a wildcard, so none of them is read as indentation, "times" or "mod".
  it('reads an SQL query without indentation, with * as star and % as a wildcard', () => {
    const sql = [
      'SELECT *',
      '  FROM Pupils',
      "  WHERE Surname LIKE 'A%' AND Year >= 10;",
      'SELECT COUNT(*) FROM Pupils;',
    ].join('\n');
    expect(programToSpeech(sql, 'sql')).toBe(
      'SQL query, 4 lines. Line 1: SELECT star. Line 2: FROM Pupils. ' +
        'Line 3: WHERE Surname LIKE A wildcard AND Year is greater than or equal to 10. ' +
        'Line 4: SELECT COUNT star FROM Pupils.',
    );
  });

  it('still reads * as times and % as mod in pseudocode', () => {
    expect(programToSpeech('x ← 7 % 2 * 3', 'pseudocode')).toBe(
      'Program (OCR pseudocode), 1 line. Line 1: x becomes 7 mod 2 times 3.',
    );
  });

  // Codex on #517: a flashcard question's program is read too.
  it('reads a flashcard question with a program: the front, then the program', () => {
    expect(
      itemSpeechText({
        id: '00000000-0000-4000-8000-00000000000a',
        topicId: 'test-topic-1',
        topicTitle: 'Test topic 1',
        draft: false,
        type: 'flashcard',
        front: 'What is printed?',
        back: '2',
        code: 'print(2)',
      }),
    ).toBe('What is printed? Program, 1 line. Line 1: print 2.');
  });

  it('reads a question with a program: the prompt, then the program, then the options', () => {
    expect(
      itemSpeechText({
        id: '00000000-0000-4000-8000-000000000009',
        topicId: 'test-topic-1',
        topicTitle: 'Test topic 1',
        draft: false,
        type: 'multiple_choice',
        prompt: 'What is printed?',
        code: 'print(1 + 1)',
        options: ['1', '2'],
      }),
    ).toBe('What is printed? Program, 1 line. Line 1: print 1 plus 1. Option 1: 1. Option 2: 2.');
  });
});
