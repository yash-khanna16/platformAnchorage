import { IconButton, Switch } from "@mui/joy";
import { DeleteForever, Edit } from "@mui/icons-material";
import { MenuItem } from "./items";

export type ItemActionsProps = {
  switching: string; // the item whose switch is being saved
  onAvailable: (item: MenuItem, available: boolean) => void;
  onEdit: (item: MenuItem) => void;
  onDelete: (item: MenuItem) => void;
};

export default function ItemActions({ item, switching, onAvailable, onEdit, onDelete }: ItemActionsProps & { item: MenuItem }) {
  return (
    <div className="flex justify-around gap-x-3">
      <Switch
        size="sm"
        checked={item.available}
        disabled={switching === item.item_id}
        onChange={(event) => onAvailable(item, event.target.checked)}
        slotProps={{ input: { "aria-label": `${item.name}, available` } }}
      />
      <IconButton aria-label={`Edit ${item.name}`} onClick={() => onEdit(item)}>
        <Edit className="text-slate-500" fontSize="small" />
      </IconButton>
      <IconButton aria-label={`Delete ${item.name}`} onClick={() => onDelete(item)}>
        <DeleteForever className="text-red-700" fontSize="small" />
      </IconButton>
    </div>
  );
}
