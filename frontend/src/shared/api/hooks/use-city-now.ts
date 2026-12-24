import { useQuery } from '@tanstack/react-query';
import { api, type ApiError } from '../client';
import { CityNow } from '../contract';

/** Counts only, open to anyone: the live numbers on the front page. */
export const useCityNow = () =>
  useQuery<CityNow, ApiError>({
    queryKey: ['city'],
    queryFn: () => api('GET', '/city/now', CityNow),
    refetchInterval: 3000,
  });
