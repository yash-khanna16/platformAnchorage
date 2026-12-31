"use client";
import SnowText from "@/app/snow/SnowText";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CircularProgress,
  DialogContent,
  DialogTitle,
  FormControl,
  FormLabel,
  Input,
  ModalDialog,
  Snackbar,
  Stack,
  Typography,
} from "@mui/joy";
import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Car from "./Car";
import Driver from "./Driver";
import { Add, Close, Info } from "@mui/icons-material";
import { addCar, addDriver } from "@/app/actions/api";
import { getAuthAdmin } from "@/app/actions/cookie";
import { fetchCarsAndDrivers, type CarType, type DriverType } from "@/app/actions/movement";
import { useMessagesChanged } from "@/app/components/messages/useMessagesChanged";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { Modal } from "@mui/joy";

function Movement() {
  const [token, setToken] = useState<string | null>(null);
  const [cars, setCars] = useState<CarType[]>([]);
  const [drivers, setDrivers] = useState<DriverType[]>([]);
  const [addCarModal, setAddCarModal] = useState<boolean>(false);
  const [addDriverModal, setAddDriverModal] = useState<boolean>(false);
  const [newCar, setNewCar] = useState("");
  const [newCarNumber, setNewCarNumber] = useState("");
  const [newDriver, setNewDriver] = useState("");
  const [newDriverNumber, setNewDriverNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  function generatePredefinedData() {
    const predefinedNames = [
      "101",
      "102",
      "103",
      "104",
      "105",
      "106",
      "107",
      "108",
      "109",
      "110",
      "111",
      "112",
      "114",
      "301",
      "302",
      "303",
      "304",
      "305",
      "306",
      "401",
      "402",
      "403",
      "404",
      "501",
      "502",
      "503",
      "504",
      "601",
      "602",
      "603",
      "604",
      "701",
      "702",
      "703",
      "704",
    ];
    const data = predefinedNames.map((name) => ({
      status: "0/4",
      name: name,
      upcoming: "",
    }));
    data.push({ name: "A-36 Studio 1", status: "0/4", upcoming: "" });
    return data;
  }

  // Generate the data
  const dummyData = generatePredefinedData();
  // const [carLoading, setCarLoading] = useState(false)
  // const [driverLoading, setDriverLoading] = useState(false)

  async function load(token: string, quietly = false) {
    try {
      if (!quietly) setLoading(true);
      const { cars, drivers } = await fetchCarsAndDrivers(token);
      setCars(cars);
      setDrivers(drivers);
      setFailed(false);
    } catch (error) {
      setFailed(true);
      console.log("Error fetching cars and drivers", error);
    }
    setLoading(false);
  }

  async function handleAddCar() {
    if (sayViewOnly()) return;
    if (token) {
      try {
        setLoading(true);
        const res = await addCar(token, newCar, newCarNumber);
        // One that exists already keeps the form open, so that what was typed is not lost
        if (!res.exists) {
          if (res.message !== "Car added successfully!") throw new Error(res.message);
          setAddCarModal(false);
          setNewCar("");
          setNewCarNumber("");
          await load(token);
        }
        setMessage(res.message);
      } catch (error) {
        setAddCarModal(false);
        setMessage("Error adding car!");
      }
      setLoading(false);
      setAlert(true);
    }
  }
  async function handleAddDriver() {
    if (sayViewOnly()) return;
    if (token) {
      try {
        setLoading(true);
        const res = await addDriver(token, newDriver, newDriverNumber);
        // One that exists already keeps the form open, so that what was typed is not lost
        if (!res.exists) {
          if (res.message !== "Driver added successfully!") throw new Error(res.message);
          setAddDriverModal(false);
          setNewDriver("");
          setNewDriverNumber("");
          await load(token);
        }
        setMessage(res.message);
      } catch (error) {
        setAddDriverModal(false);
        setMessage("Error Adding Driver!");
      }
      setLoading(false);
      setAlert(true);
    }
  }

  function handleDeleteError() {
    setAlert(true);
    setMessage("Something went wrong, Please try again later!");
  }

  useEffect(() => {
    getAuthAdmin().then((auth) => {
      if (auth) setToken(auth.value);
    });
  }, []);

  useEffect(() => {
    if (token) load(token);
  }, [token]);
  // A phone number was changed.
  useMessagesChanged(
    useCallback(() => {
      if (token) load(token, true);
    }, [token])
  );

  return (
    <div className="flex py-5 px-5 h-screen overflow-hidden">
      <div className="w-[30%] p-2 overflow-auto h-screen max-lg:w-[40%]">
        <div className="text-3xl max-lg:text-2xl font-semibold text-center flex justify-between max-md:flex-col max-md:gap-y-4">
          <div className={`${loading && "animate-pulse"}`}><SnowText>Drivers</SnowText></div>
          {loading && <div className="h-9 animate-pulse bg-gray-200 w-32 rounded-md"></div>}
          {!loading && (
            <Button
              color="neutral"
              onClick={() => {
                setAddDriverModal(true);
              }}
              variant="outlined"
              startDecorator={<Add />}
            >
              Add Driver
            </Button>
          )}
        </div>
        {loading && (
          <div className="flex flex-wrap animate-pulse justify-around gap-x-10 my-10 gap-y-10 max">
            {dummyData.map((element, index) => (
              <div className="flex flex-col items-center justify-center space-y-3" key={index}>
                <div className="w-[90px] h-[90px] rounded-full bg-gray-200"></div>
                <div className="w-16 h-5 bg-gray-200 rounded-2xl"></div>
              </div>
            ))}
          </div>
        )}
        {!loading && failed && <div className="my-10">Something went wrong. Please try again.</div>}
        {!loading && !failed && (
          <div className="flex flex-wrap justify-around gap-x-5 my-10 gap-y-10 max">
            {drivers.map((driver) => (
              <Driver
                key={driver.name}
                driver={driver}
                token={token ?? ""}
                onDeleted={() => load(token ?? "")}
                onError={handleDeleteError}
              />
            ))}
          </div>
        )}
      </div>
      <div className="w-[70%] py-5 px-12 max-lg:p-2 overflow-auto h-screen border-l max-lg:w-[60%]">
        <div className="text-3xl max-lg:text-2xl font-semibold text-center flex justify-between max-md:flex-col max-md:gap-y-4">
          <div className={`${loading && "animate-pulse"}`}><SnowText>Cars</SnowText></div>
          <div>
            {loading && <div className="h-9 animate-pulse bg-gray-200 w-32 rounded-md"></div>}
            {!loading && (
              <Button
                color="neutral"
                variant="outlined"
                onClick={() => {
                  setAddCarModal(true);
                }}
                startDecorator={<Add />}
              >
                Add Car
              </Button>
            )}
          </div>
        </div>
        {loading && (
          <div className="flex gap-x-8 gap-y-5 animate-pulse flex-wrap my-10">
            {dummyData.map((element, index) => (
              <div key={index} className="h-40 w-[300px] flex border rounded-2xl ">
                <div className="w-1/2">
                  <div className="w-28 h-6 mt-10 mx-5 bg-gray-200 rounded-2xl"></div>
                  <div className="w-16 h-6 mt-10 mx-5 bg-gray-200 rounded-2xl"></div>
                </div>
                <div className="w-24 h-20 my-auto mx-5 rounded-md bg-gray-200"></div>
              </div>
            ))}
          </div>
        )}
        {!loading && failed && <div className="my-10">Something went wrong. Please try again.</div>}
        {!loading && !failed && (
          <div className="flex gap-x-8 gap-y-5 flex-wrap my-10">
            {cars.map((car) => (
              <Car
                key={car.number}
                token={token ?? ""}
                open={car}
                onDeleted={() => load(token ?? "")}
                onError={handleDeleteError}
                name={`${car.name}`}
                status={car.status }
                number={car.number}
                distance=""
                time=""
              />
            ))}
          </div>
        )}
      </div>
      <Modal open={addCarModal} onClose={() => setAddCarModal(false)}>
        <ModalDialog>
          <DialogTitle>Add New Car</DialogTitle>
          <DialogContent>Enter details of the new car. </DialogContent>
          <form
            onSubmit={(event: React.FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              handleAddCar();
            }}
          >
            <Stack spacing={2}>
              <FormControl>
                <div className="space-y-2">
                  {/* <FormLabel>Add Car</FormLabel> */}
                  <Input
                    value={newCar}
                    onChange={(e) => {
                      setNewCar(e.target.value);
                    }}
                    placeholder="Name"
                    autoFocus
                    required
                  />
                  <Input
                    value={newCarNumber}
                    placeholder="Number"
                    onChange={(e) => {
                      setNewCarNumber(e.target.value);
                    }}
                    autoFocus
                    required
                  />
                </div>
              </FormControl>
              <Button loading={loading} type="submit">
                Submit
              </Button>
            </Stack>
          </form>
        </ModalDialog>
      </Modal>
      <Modal open={addDriverModal} onClose={() => setAddDriverModal(false)}>
        <ModalDialog>
          <DialogTitle>Add New Driver</DialogTitle>
          <DialogContent>Enter details of the new driver. </DialogContent>
          <form
            onSubmit={(event: React.FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              handleAddDriver();
              // if (newDriver) {
              //   setAddDriverModal(false);
              // }
            }}
          >
            <Stack spacing={2}>
              <FormControl>
                <div className="space-y-2">
                  {/* <FormLabel>Add Car</FormLabel> */}
                  <Input
                    value={newDriver}
                    onChange={(e) => {
                      setNewDriver(e.target.value);
                    }}
                    placeholder="Name"
                    required
                  />
                  <Input
                    value={newDriverNumber}
                    placeholder="Phone"
                    onChange={(e) => {
                      setNewDriverNumber(e.target.value);
                    }}
                  />
                </div>
              </FormControl>
              <Button loading={loading} type="submit">
                Submit
              </Button>
            </Stack>
          </form>
        </ModalDialog>
      </Modal>
      <Snackbar
        open={alert}
        autoHideDuration={5000}
        onClose={() => {
          setAlert(false);
        }}
      >
        <Info /> {message}{" "}
        <span onClick={() => setAlert(false)} className="cursor-pointer hover:bg-close-hover">
          <Close />
        </span>{" "}
      </Snackbar>
    </div>
  );
}

export default Movement;
