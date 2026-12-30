import { act, renderHook } from '@testing-library/react';
import { useWide } from './useWide';

afterEach(() => vi.unstubAllGlobals());

describe('a big monitor', () => {
  it('is known from the window, and follows it as it is resized', () => {
    let tell = () => {};
    const list = {
      matches: false,
      addEventListener: (_: string, listen: () => void) => (tell = listen),
      removeEventListener: vi.fn(),
    };
    const matchMedia = vi.fn(() => list);
    vi.stubGlobal('matchMedia', matchMedia);
    const { result } = renderHook(() => useWide());
    expect(matchMedia).toHaveBeenCalledWith('(min-width: 1600px)');
    expect(result.current).toBe(false);
    act(() => {
      list.matches = true;
      tell();
    });
    expect(result.current).toBe(true);
  });

  it('is not assumed where the browser cannot say', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(renderHook(() => useWide()).result.current).toBe(false);
  });
});
