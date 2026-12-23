import { useQuery } from '@tanstack/react-query';
import { api, ApiError } from '../client';
import { Ambulance, Hospital } from '../contract';

export const useAmbulances = () =>
  useQuery<Ambulance[], ApiError>({
    queryKey: ['ambulances'],
    queryFn: () => api('GET', '/ambulances', Ambulance.array()),
    refetchInterval: 2000,
  });

export const useHospitals = () =>
  useQuery<Hospital[], ApiError>({
    queryKey: ['hospitals'],
    queryFn: () => api('GET', '/hospitals', Hospital.array()),
    refetchInterval: 5000,
  });
