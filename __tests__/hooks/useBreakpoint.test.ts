import { renderHook } from '@testing-library/react-native';
import { useWindowDimensions } from 'react-native';
import { useBreakpoint } from '../../src/hooks/useBreakpoint';

jest.mock('react-native', () => ({
  useWindowDimensions: jest.fn(),
}));

const mockedUseWindowDimensions = useWindowDimensions as jest.MockedFunction<
  typeof useWindowDimensions
>;

const mockWidth = (width: number) => {
  mockedUseWindowDimensions.mockReturnValue({
    width,
    height: 800,
    scale: 1,
    fontScale: 1,
  });
};

describe('useBreakpoint', () => {
  it('returns mobile below 768px', () => {
    mockWidth(767);
    const { result } = renderHook(() => useBreakpoint());
    expect(result.current).toBe('mobile');
  });

  it('returns tablet at exactly 768px', () => {
    mockWidth(768);
    const { result } = renderHook(() => useBreakpoint());
    expect(result.current).toBe('tablet');
  });

  it('returns tablet at 1023px', () => {
    mockWidth(1023);
    const { result } = renderHook(() => useBreakpoint());
    expect(result.current).toBe('tablet');
  });

  it('returns desktop at exactly 1024px', () => {
    mockWidth(1024);
    const { result } = renderHook(() => useBreakpoint());
    expect(result.current).toBe('desktop');
  });

  it('returns desktop above 1024px', () => {
    mockWidth(1920);
    const { result } = renderHook(() => useBreakpoint());
    expect(result.current).toBe('desktop');
  });

  it('returns mobile at 0px', () => {
    mockWidth(0);
    const { result } = renderHook(() => useBreakpoint());
    expect(result.current).toBe('mobile');
  });
});
