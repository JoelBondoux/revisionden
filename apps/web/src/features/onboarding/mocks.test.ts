import { EnrolmentSchema } from '@revisionden/core';
import { createOnboardingApi } from './api';

// The mock API (dev mock mode and route tests) answers the pupil's add and remove (F36).
describe('onboarding mocks: subjects for fun', () => {
  const api = createOnboardingApi({ baseUrl: 'https://api.test' });

  it('adds a subject for fun as an interest subject', async () => {
    const added = await api.addMySubject({ subjectId: 'gcse-drama', board: 'AQA', tier: 'none' });
    expect(EnrolmentSchema.parse(added)).toMatchObject({
      subjectId: 'gcse-drama',
      board: 'AQA',
      tier: 'none',
      kind: 'interest',
    });
  });

  it('removes a subject for fun', async () => {
    await expect(api.removeMySubject('gcse-drama')).resolves.toBeUndefined();
  });
});
