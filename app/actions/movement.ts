"use server";

import { fetchAllCars, fetchAllDrivers } from "@/app/actions/api";

export type OpenTrips = {
  trips: number; // trips that are not over yet
  next_trip: string | null;
};
export type CarType = OpenTrips & {
  name: string;
  number: string;
  status: number;
};
export type DriverType = OpenTrips & {
  name: string;
  phone: string | null; // as it was typed
  number: string | null; // the same to read, null when nobody can call it
  status: number;
};

// Both lists in one request. The server answers an error as an object, never as a list.
export async function fetchCarsAndDrivers(
  token: string
): Promise<{ cars: CarType[]; drivers: DriverType[] }> {
  const [cars, drivers] = await Promise.all([fetchAllCars(token), fetchAllDrivers(token)]);
  if (!Array.isArray(cars) || !Array.isArray(drivers)) {
    throw new Error("Cars and drivers could not be loaded");
  }
  return { cars, drivers };
}
