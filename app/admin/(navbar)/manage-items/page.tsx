"use client";
import SnowText from "@/app/snow/SnowText";
import { deleteItem, fetchAllItems, putItem, saveDayAndNight, updateItem, updateCategory } from "@/app/actions/api";
import { getAuthAdmin } from "@/app/actions/cookie";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import {
  Autocomplete,
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormLabel,
  IconButton,
  Input,
  Modal,
  ModalDialog,
  Option,
  Select,
  Snackbar,
  Stack,
  Switch,
  Textarea,
} from "@mui/joy";
import { useEffect, useState } from "react";
import veg from "@/app/assets/veg.svg";
import nonveg from "@/app/assets/nonveg.svg";
import Image from "next/image";
import {
  Add,
  CleaningServices,
  Close,
  DeleteForever,
  Edit,
  Info,
  WarningRounded,
} from "@mui/icons-material";

type MenuItem = {
  available: boolean;
  category: string;
  description: string;
  item_id: string;
  name: string;
  price: number;
  time_to_prepare: number;
  type: string;
  base_price: number;
  category_id: string;
  sequence: number;
  day_and_night?: boolean;
};

// The kitchen's hours matter only for food with a price. Essentials can always be ordered, included meals never.
const sellsByTheClock = (category: string, items: MenuItem[]) =>
  category.trim().toLowerCase() !== "essentials" && items.some((item) => item.price > 0);

type ItemsByCategory = Record<string, MenuItem[]>;

function Items() {
  const [items, setItems] = useState<ItemsByCategory>({});
  const [token, setToken] = useState("");
  const [addItem, setAddItem] = useState(false);
  const [reload, setReload] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [categories, setCategories] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>(["veg", "nonveg"]);
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState("");
  const [alert, setAlert] = useState(false);
  const [message, setMessage] = useState("");
  const [edit, setEdit] = useState(false);
  const [editId, setEditId] = useState("");
  const [del, setDel] = useState(false);
  const [editCategoryModal, setEditCategoryModal] = useState(false);
  const [originalCategory, setOriginalCategory] = useState({ category: "", sequence: 0 });
  const [newCategory, setNewCategory] = useState({ category: "", sequence: 0 });
  const [delId, setDelId] = useState("");
  const [newItem, setNewItem] = useState<MenuItem>({
    available: true,
    category: "",
    description: "",
    item_id: "",
    name: "",
    price: 0,
    time_to_prepare: 0,
    type: "",
    base_price: 0,
    category_id: "",
    sequence: 0,
  });

  useEffect(() => {
    getAuthAdmin().then((auth) => {
      if (auth) setToken(auth.value);
    });
  }, []);

  useEffect(() => {
    if (token !== "") {
      fetchAllItems(token)
        .then((items: MenuItem[]) => {
          console.log(items);
  
          // Sort items based on sequence number
          const sortedItems = items.sort((a, b) => a.sequence - b.sequence);
  
          // Group items by category and sort each category by item_id
          const itemsByCategory = sortedItems.reduce<Record<string, MenuItem[]>>((acc, item) => {
            if (!acc[item.category]) {
              acc[item.category] = [];
            }
            acc[item.category].push(item);
  
            // Sort items within each category by item_id
            acc[item.category] = acc[item.category].sort((a, b) => a.name.localeCompare(b.name));
            
            return acc;
          }, {});
  
          // Sort categories based on the sequence of the first item in each category
          const sortedCategories = Object.keys(itemsByCategory).sort((a, b) => {
            const firstItemInCategoryA = itemsByCategory[a][0].sequence;
            const firstItemInCategoryB = itemsByCategory[b][0].sequence;
            return firstItemInCategoryA - firstItemInCategoryB;
          });
  
          setItems(itemsByCategory);
          setCategories(sortedCategories);
        })
        .catch((error) => {
          console.log("error fetching all items: ", error);
        });
    }
  }, [token, reload]);
  

  const updateCategorySequences = (updatedCategory: string, newSequence: number): string[] => {
    const updatedCategories = [...categories];
  
    const filteredCategories = updatedCategories.filter(
      (category) => category !== updatedCategory
    );
  
    const reorderedCategories: string[] = [];
    let inserted = false;
  
    filteredCategories.forEach((category, index) => {
      if (index === newSequence - 1) {
        reorderedCategories.push(updatedCategory);
        inserted = true;
      }
      reorderedCategories.push(category);
    });
  
    if (!inserted) reorderedCategories.push(updatedCategory);
  
    setCategories(reorderedCategories);
  
    return reorderedCategories;
  };
  

  const handleAvailabilityChange =
    (category: string, index: number) => async (event: React.ChangeEvent<HTMLInputElement>) => {
      if (sayViewOnly()) return;
      const newItems = { ...items };
      newItems[category][index].available = event.target.checked;
      try {
        setLoading(true);
        const res = await updateItem(token, newItems[category][index]);
        const items: MenuItem[] = await fetchAllItems(token);
        const itemsByCategory = items.reduce<Record<string, MenuItem[]>>((acc, item) => {
          if (!acc[item.category]) {
            acc[item.category] = [];
          }
          acc[item.category].push(item);
          return acc;
        }, {});
        setItems(itemsByCategory);
        setReload(!reload);
        setCategories(Object.keys(itemsByCategory));
        setLoading(false);
        setAlert(true);
        setMessage("Availability updated successfully");
      } catch (error) {
        console.log("Error updating availability item ", error);
        setLoading(false);
        setAlert(true);
        setMessage("Something Went Wrong!");
      }
      // setItems(newItems);
    };

  // Whether guests can order this dish while the full kitchen is closed.
  const handleDayAndNight = async (item: MenuItem, dayAndNight: boolean) => {
    if (sayViewOnly()) return;
    setSwitching(item.item_id);
    const answer = await saveDayAndNight(token, item.item_id, dayAndNight).catch(() => ({ ok: false as const, message: "Please check the internet and try again." }));
    if (answer.ok) {
      setItems((all) => ({
        ...all,
        [item.category]: all[item.category].map((other) => (other.item_id === item.item_id ? { ...other, day_and_night: dayAndNight } : other)),
      }));
    }
    setSwitching("");
    setAlert(true);
    setMessage(!answer.ok ? answer.message : dayAndNight ? `${item.name} can be ordered day and night` : `${item.name} can be ordered in kitchen hours only`);
  };

  const closeEdit = () => {
    setEdit(false);
    setReload(!reload); // what was typed but not saved must not stay in the list
  };

  const handleEditChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    value?: string
  ) => {
    const { name, value: targetValue } = e.target as HTMLInputElement;
    const fieldName = name as keyof MenuItem; // Ensure name is a valid key of MenuItem

    setItems((prevItems) => {
      const updatedItems = { ...prevItems };
      for (const category in updatedItems) {
        const itemIndex = updatedItems[category].findIndex((item) => item.item_id === editId);
        if (itemIndex !== -1) {
          // Use a type-safe utility function to update the item
          updatedItems[category][itemIndex] = {
            ...updatedItems[category][itemIndex],
            [fieldName]: castValueToFieldType(fieldName, targetValue, value),
          };
        }
      }
      return updatedItems;
    });
  };

  // Utility function to handle type-safe assignment
  function castValueToFieldType<T extends keyof MenuItem>(
    key: T,
    value: string,
    altValue?: string
  ): MenuItem[T] {
    if (key === "price" || key === "time_to_prepare") {
      return Number(value) as MenuItem[T]; // Convert to number
    } else if (key === "type" || key === "category") {
      return (altValue || value) as MenuItem[T]; // Use alternative value if provided
    } else {
      return value as MenuItem[T]; // Default case, assume string
    }
  }

  function getItem(itemId: string): MenuItem | null {
    for (const category in items) {
      const item = items[category].find((item) => item.item_id === itemId);
      if (item) {
        item.sequence=categories.length+1;
        return item;
      }
    }
    return null; // Return null if no item with the given item_id is found
  }

  return (
    <div className="m-10 max-xl:mx-5">
      <div className=" font-semibold text-slate-800 text-3xl"><SnowText>Menu Listing</SnowText></div>
      <div className="text-order-text w-full my-5 ">
        <div className="w-full gap-x-3 flex justify-end">
          <Button
            onClick={() => {
              setAddItem(true);
            }}
            className=""
            variant="outlined"
            color="neutral"
            startDecorator={<Add />}
          >
            Add Item
          </Button>
          {/* <Button className="" variant="solid" color="primary">
                        Apply Changes
                    </Button> */}
        </div>
        {/* <AccordionGroup disableDivider transition="0.2s ease"> */}
        {Object.keys(items).map((key, index: number) => (
          <div key={index} className="my-5 border bg-white p-4 rounded-2xl shadow-md">
            <div className="flex justify-between">
              <div className="text-2xl px-4 text-black font-medium my-3 capitalize"> {key}</div>
              <div>
                <IconButton
                  onClick={() => {
                    setOriginalCategory({ category: key, sequence: items[key][0].sequence });
                    setNewCategory({ category: key, sequence: items[key][0].sequence });
                    setEditCategoryModal(true);
                  }}
                >
                  <Edit className="text-slate-500" fontSize="small" />
                </IconButton>
              </div>
            </div>
            <div className="w-full overflow-scroll " style={{ scrollbarWidth: "none" }}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="font-bold border-b">
                    <th className="w-[20%] px-4 py-2 text-left">Item Name</th>
                    <th className="w-[10%] px-4 py-2 text-left">Price</th>
                    <th className="w-[10%] px-4 py-2 text-left">Base Price</th>
                    <th className="w-[10%] px-4 py-2 text-left">Time to Prepare</th>
                    <th className="w-[10%] px-4 py-2 text-center">Type</th>
                    <th className="w-[48%] min-w-40 px-4 py-2 text-left">Description</th>
                    {sellsByTheClock(key, items[key]) && <th className="px-4 py-2 text-center whitespace-nowrap">Day and night</th>}
                    <th className="w-[12%] px-4 py-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items[key].map((item, index) => (
                    <tr key={item.item_id} className="border-b">
                      <td className="w-[20%] px-4 py-2 font-medium">{item.name}</td>
                      <td className="w-[10%] px-4 py-2">₹{item.price}</td>
                      <td className="w-[10%] px-4 py-2">₹{item.base_price}</td>
                      <td className="w-[10%] px-4 py-2">{item.time_to_prepare} mins</td>
                      <td className="w-[10%] px-4 py-2 ">
                        <Image
                          className="mx-auto"
                          width={18}
                          height={18}
                          alt={item.type}
                          src={item.type === "veg" ? veg.src : nonveg.src}
                        />
                      </td>
                      <td className="w-[48%] min-w-40 px-4 py-2">{item.description}</td>
                      {sellsByTheClock(key, items[key]) && (
                        <td className="px-4 py-2 text-center">
                          <Switch
                            size="sm"
                            checked={!!item.day_and_night}
                            disabled={switching === item.item_id}
                            onChange={(event) => handleDayAndNight(item, event.target.checked)}
                            slotProps={{ input: { "aria-label": `${item.name}, day and night` } }}
                          />
                        </td>
                      )}
                      <td className="w-[12%] px-4 py-2 ">
                        <div className="flex justify-around gap-x-3">
                          <Switch
                            size="sm"
                            checked={item.available}
                            onChange={handleAvailabilityChange(key, index)}
                          />
                          <IconButton
                            onClick={() => {
                              setEdit(true);
                              setEditId(item.item_id);
                            }}
                          >
                            <Edit className="text-slate-500" fontSize="small" />
                          </IconButton>
                          <IconButton
                            onClick={() => {
                              setDel(true);
                              setDelId(item.item_id);
                            }}
                          >
                            <DeleteForever className="text-red-700" fontSize="small" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
        {/* </AccordionGroup> */}
      </div>
      <div className=""></div>
      <Modal open={addItem} onClose={() => setAddItem(false)}>
        <ModalDialog size="lg" sx={{ width: 800, padding: 3 }}>
          <DialogTitle>
            <span className="text-2xl">Add New Item</span>
          </DialogTitle>
          <DialogContent>
            <span className="text-lg">Enter details of the new item.</span>{" "}
            <form
              className=""
              onSubmit={async (event: React.FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                if (sayViewOnly()) return;
                // console.log("submit: ", newItem);
                try {
                  setLoading(true);
                  newItem.sequence=categories.length + 1;
                  const res = await putItem(token, newItem);
                  const items: MenuItem[] = await fetchAllItems(token);
                  const itemsByCategory = items.reduce<Record<string, MenuItem[]>>((acc, item) => {
                    if (!acc[item.category]) {
                      acc[item.category] = [];
                    }
                    acc[item.category].push(item);
                    return acc;
                  }, {});
                  setItems(itemsByCategory);
                  setCategories(Object.keys(itemsByCategory));
                  setReload(!reload);
                  setLoading(false);
                  setAlert(true);
                  setAddItem(false);
                  setMessage("Item inserted successfully");
                } catch (error) {
                  console.log("Error inserting item ", error);
                  setLoading(false);
                  setAlert(true);
                  setMessage("Something Went Wrong!");
                }
              }}
            >
              <Stack spacing={2}>
                <div className="gap-3 grid grid-cols-2 max-sm:grid-cols-1 ">
                  <FormControl size="lg">
                    <FormLabel>Item Name</FormLabel>
                    <Input
                      value={newItem.name}
                      onChange={(e) => {
                        setNewItem({ ...newItem, name: e.target.value });
                      }}
                      placeholder="Paneer Butter Masala"
                      autoFocus
                      required
                    />
                  </FormControl>
                  <FormControl size="lg">
                    <FormLabel>Item Price</FormLabel>
                    <Input
                      value={newItem.price === 0 ? "" : newItem.price}
                      onChange={(e) => {
                        setNewItem({ ...newItem, price: Number(e.target.value) });
                      }}
                      type="number"
                      placeholder="250"
                      autoFocus
                      required
                    />
                  </FormControl>
                  <FormControl size="lg">
                    <FormLabel>Base Price</FormLabel>
                    <Input
                      value={newItem.base_price === 0 ? "" : newItem.base_price}
                      onChange={(e) => {
                        setNewItem({ ...newItem, base_price: Number(e.target.value) });
                      }}
                      type="number"
                      placeholder="200"
                      autoFocus
                      required
                    />
                  </FormControl>
                  <FormControl size="lg">
                    <FormLabel>Time to Prepare (in mins)</FormLabel>
                    <Input
                      value={newItem.time_to_prepare === 0 ? "" : newItem.time_to_prepare}
                      onChange={(e) => {
                        setNewItem({ ...newItem, time_to_prepare: Number(e.target.value) });
                      }}
                      type="number"
                      placeholder="Time To Prepare(in mins)"
                      autoFocus
                      required
                    />
                  </FormControl>
                  <FormControl size="lg">
                    <FormLabel>Type</FormLabel>
                    <Select
                      placeholder="veg"
                      required
                      value={newItem.type}
                      onChange={(event, value) => {
                        setNewItem({ ...newItem, type: value as string });
                      }}
                    >
                      {types.map((type) => (
                        <Option key={type} value={type}>
                          {type}
                        </Option>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl size="lg">
                    <FormLabel>Category</FormLabel>
                    <Autocomplete
                      freeSolo
                      placeholder="lunch"
                      required
                      onInputChange={(e, value) => {
                        setNewItem({ ...newItem, category: value });
                      }}
                      onChange={(event, value) => {
                        if (value) {
                          setNewItem({ ...newItem, category: value });
                        }
                      }}
                      options={categories}
                    />
                  </FormControl>
                  <div className="sm:col-span-2">
                    <FormControl size="lg">
                      <FormLabel>Description</FormLabel>
                      <Textarea
                        value={newItem.description}
                        onChange={(e) => {
                          setNewItem({ ...newItem, description: e.target.value });
                        }}
                        minRows={3}
                        placeholder="Paneer Butter Masala is a rich, creamy Indian dish featuring tender paneer cubes in a spiced tomato-based gravy, flavored with butter and aromatic spices"
                        autoFocus
                        required
                      />
                    </FormControl>
                  </div>
                </div>
                <Button size="lg" loading={loading} type="submit">
                  Add Item
                </Button>
              </Stack>
            </form>
          </DialogContent>
        </ModalDialog>
      </Modal>
      <Modal open={edit} onClose={closeEdit}>
        <ModalDialog size="lg" sx={{ width: 800, padding: 3 }}>
          <DialogTitle>
            <span className="text-2xl">Edit Item</span>
          </DialogTitle>
          <DialogContent>
            <span className="text-lg">Enter details of the item.</span>
            <form
              onSubmit={async (event: React.FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                if (sayViewOnly()) return;
                try {
                  if (getItem(editId)) {
                    setLoading(true);
                    const res = await updateItem(token, getItem(editId) as MenuItem);
                    const items: MenuItem[] = await fetchAllItems(token);
                    const itemsByCategory = items.reduce<Record<string, MenuItem[]>>(
                      (acc, item) => {
                        if (!acc[item.category]) {
                          acc[item.category] = [];
                        }
                        acc[item.category].push(item);
                        return acc;
                      },
                      {}
                    );
                    setItems(itemsByCategory);
                    setCategories(Object.keys(itemsByCategory));
                    setLoading(false);
                    setReload(!reload)
                    setAlert(true);
                    setEdit(false);
                    setMessage("Item updated successfully");
                  }
                } catch (error) {
                  console.log("Error updating item ", error);
                  setLoading(false);
                  setAlert(true);
                  setMessage("Something Went Wrong!");
                }
              }}
            >
              <Stack spacing={2}>
                <div className="gap-3 grid grid-cols-2 max-sm:grid-cols-1">
                  <FormControl size="lg">
                    <FormLabel>Item Name</FormLabel>
                    <Input
                      name="name"
                      value={getItem(editId)?.name}
                      onChange={handleEditChange}
                      placeholder="Item Name"
                      autoFocus
                      required
                    />
                  </FormControl>
                  <FormControl size="lg">
                    <FormLabel>Item Price</FormLabel>
                    <Input
                      name="price"
                      value={getItem(editId)?.price}
                      onChange={handleEditChange}
                      type="number"
                      placeholder="Price"
                      required
                    />
                  </FormControl>
                  <FormControl size="lg">
                    <FormLabel>Base Price</FormLabel>
                    <Input
                      name="base_price"
                      value={getItem(editId)?.base_price}
                      onChange={handleEditChange}
                      type="number"
                      placeholder="Base Price"
                      required
                    />
                  </FormControl>
                  <FormControl size="lg">
                    <FormLabel>Time to Prepare (in mins)</FormLabel>
                    <Input
                      name="time_to_prepare"
                      value={getItem(editId)?.time_to_prepare}
                      onChange={handleEditChange}
                      type="number"
                      placeholder="Time To Prepare (in mins)"
                      required
                    />
                  </FormControl>
                  <FormControl size="lg">
                    <FormLabel>Type</FormLabel>
                    <Select
                      name="type"
                      placeholder="Type"
                      value={getItem(editId)?.type || ""}
                      onChange={(event, value) => {
                        const name = "type";
                        setItems((prevItems) => {
                          const updatedItems = { ...prevItems };
                          for (const category in updatedItems) {
                            const itemIndex = updatedItems[category].findIndex(
                              (item) => item.item_id === editId
                            );
                            if (itemIndex !== -1) {
                              updatedItems[category][itemIndex] = {
                                ...updatedItems[category][itemIndex],
                                [name]: value as string,
                              };
                            }
                          }
                          return updatedItems;
                        });
                      }}
                    >
                      {types.map((type) => (
                        <Option key={type} value={type}>
                          {type}
                        </Option>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl size="lg">
                    <FormLabel>Category</FormLabel>
                    <Autocomplete
                      name="category"
                      freeSolo
                      placeholder="Category"
                      value={getItem(editId)?.category}
                      onInputChange={(_, value) =>
                        handleEditChange(
                          { target: { name: "category" } } as React.ChangeEvent<HTMLInputElement>,
                          value
                        )
                      }
                      options={categories}
                    />
                  </FormControl>
                  <div className="sm:col-span-2">
                    <FormControl size="lg">
                      <FormLabel>Description</FormLabel>
                      <Textarea
                        name="description"
                        value={getItem(editId)?.description}
                        onChange={handleEditChange}
                        minRows={3}
                        placeholder="Description"
                        autoFocus
                        required
                      />
                    </FormControl>
                  </div>
                </div>
                <Button size="lg" loading={loading} type="submit">
                  Edit Item
                </Button>
              </Stack>
            </form>
          </DialogContent>
        </ModalDialog>
      </Modal>

      <Snackbar
        open={alert}
        autoHideDuration={5000}
        // color="danger"
        onClose={() => {
          setAlert(false);
        }}
      >
        <div className="flex justify-between w-full">
          <div>
            <Info /> {message}
          </div>
          <div onClick={() => setAlert(false)} className="cursor-pointer hover:bg-close-hover">
            <Close />
          </div>
        </div>
      </Snackbar>
      <Modal
        open={del}
        onClose={() => {
          setDel(false);
        }}
      >
        <ModalDialog variant="outlined" size="md">
          <DialogTitle>
            <WarningRounded />
            Confirmation
          </DialogTitle>
          <Divider />
          <div>Are you sure you want to delete this item?</div>
          <DialogActions>
            <Button
              variant="solid"
              color="danger"
              loading={loading}
              onClick={async () => {
                if (sayViewOnly()) return;
                try {
                  setLoading(true);
                  await deleteItem(token, delId);
                  const items: MenuItem[] = await fetchAllItems(token);
                  const itemsByCategory = items.reduce<Record<string, MenuItem[]>>((acc, item) => {
                    if (!acc[item.category]) {
                      acc[item.category] = [];
                    }
                    acc[item.category].push(item);
                    return acc;
                  }, {});
                  setItems(itemsByCategory);
                  setCategories(Object.keys(itemsByCategory));
                  setAlert(true);
                  setReload(!reload);
                  setMessage("Item deleted successfully");
                  setLoading(false);
                  setDel(false);
                } catch (error) {
                  setLoading(false);
                  setDel(false);
                  setAlert(true);
                  setMessage("Something Went Wrong!");
                }
              }}
            >
              Confirm
            </Button>
            <Button variant="plain" color="neutral" onClick={() => setDel(false)}>
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      <Modal
        open={editCategoryModal}
        onClose={() => {
          setEditCategoryModal(false);
          setOriginalCategory({ category: "", sequence: 0 });
          setNewCategory({ category: "", sequence: 0 });
        }}
      >
        <ModalDialog size="lg" sx={{ width: 800, padding: 3 }}>
          <DialogTitle>
            <span className="text-2xl">Edit Category</span>
          </DialogTitle>
          <DialogContent>
            <span className="text-lg">Enter details of the category</span>

            <form
              onSubmit={async (event: React.FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                if (sayViewOnly()) return;
                try {
                  setLoading(true);
                  const reorderedCategories = updateCategorySequences(originalCategory.category, newCategory.sequence);
                  // Use the reordered categories directly in the API call
                  const res = await updateCategory(token, originalCategory.category, newCategory.category, reorderedCategories);
                  setOriginalCategory({ category: "", sequence: 0 });
                  setNewCategory({ category: "", sequence: 0 });
                  setEditCategoryModal(false);
                  setReload(!reload);
                  setLoading(false);
                  setAlert(true);
                  setEdit(false);
                  setMessage("Category updated successfully");
                } catch (error) {
                  console.log("Error updating item ", error);
                  setLoading(false);
                  setAlert(true);
                  setMessage("Something Went Wrong!");
                }
              }}
            >
              <div className="gap-3 grid grid-cols-2 max-sm:grid-cols-1">
                <FormControl size="lg">
                  <FormLabel>Category Name</FormLabel>
                  <Input
                    name="categoryChange"
                    value={newCategory.category}
                    onChange={(e) => {
                      setNewCategory({ ...newCategory, category: e.target.value });
                    }}
                    placeholder="Category Name"
                    autoFocus
                    required
                  />
                </FormControl>

                <FormControl size="lg">
                  <FormLabel>Sequence Number</FormLabel>
                  <Input
                    name="sequence"
                    value={newCategory.sequence}
                    onChange={(e) => {
                      if(parseInt(e.target.value)>categories.length){
                        setNewCategory({ ...newCategory, sequence: categories.length});
                      }
                      else{
                        setNewCategory({ ...newCategory, sequence: parseInt(e.target.value) });
                      }
                    }}
                    type="number"
                    placeholder="Sequence"
                    required
                  />
                </FormControl>
              </div>
              <div className="flex justify-end">
                <Button
                  size="lg"
                  className="mt-5 mr-3 bg-red-600 hover:bg-red-700"
                  onClick={() => {
                    setEditCategoryModal(false);
                    setOriginalCategory({ category: "", sequence: 0 });
                    setNewCategory({ category: "", sequence: 0 });
                  }}
                  type="button"
                >
                  Cancel
                </Button>
                <Button
                  size="lg"
                  className="mt-5 bg-green-600 hover:bg-green-700"
                  loading={loading}
                  type="submit"
                >
                  Edit Category
                </Button>
              </div>
            </form>
          </DialogContent>
        </ModalDialog>
      </Modal>
    </div>
  );
}

export default Items;
