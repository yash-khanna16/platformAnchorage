"use client";
import { Alert, Button, DialogTitle, FormControl, FormHelperText, FormLabel, Input, Modal, ModalClose, ModalDialog } from "@mui/joy";
import React, { useRef, useState } from "react";
import { Mark } from "@/app/components/brand/Companies";
import type { Company } from "@/app/lib/brand";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { removeCompany, saveCompany } from "@/app/lib/website";
import Confirm from "../manage-staff/Confirm";
import { LOGO } from "./Companies";
import { Ink, logoInk } from "./logoInk";

type Props = {
  company?: Company; // without one, a new one
  onSaved: (companies: Company[], message: string) => void;
  onClose: () => void;
};

export default function CompanyForm({ company, onSaved, onClose }: Props) {
  const [id] = useState(() => company?.id ?? crypto.randomUUID()); // so that saving twice makes one company
  const [name, setName] = useState(company?.name ?? "");
  const [picture, setPicture] = useState<Ink | null>(); // null takes the logo away, without it nothing changes
  const [wrong, setWrong] = useState<{ name?: string; logo?: string; all?: string }>({});
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const logo = picture ? { file: "", ...picture } : picture === null ? null : company?.logo ?? null;

  const choose = async ({ target }: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = target.files?.[0];
    target.value = ""; // the same file can be chosen again
    if (!chosen) return;
    const ink = await logoInk(chosen);
    if (ink) setPicture(ink);
    setWrong({ ...wrong, logo: ink ? undefined : "This picture doesn't work. Try a PNG or JPG of the logo." });
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) return setWrong({ name: "Enter the name." });
    if (sayViewOnly()) return;
    setBusy(true);
    setWrong({});
    const answer = await saveCompany({ id, name, logo: picture && { picture: picture.src.split(",")[1], width: picture.width, height: picture.height } });
    if (answer.ok) return onSaved(answer.data, company ? "Saved" : `${name.trim()} added`);
    setWrong({ all: answer.message ?? "Not saved. Check the internet and try again." });
    setBusy(false);
  };

  const remove = async () => {
    const answer = await removeCompany(id);
    if (!answer.ok) return answer.message ?? "Not removed. Check the internet and try again.";
    onSaved(answer.data, `${company?.name} removed`);
  };

  return (
    <>
      <Modal open onClose={() => !busy && onClose()}>
        <ModalDialog
          variant="outlined"
          component="form"
          noValidate
          onSubmit={save}
          sx={{ width: 460, maxWidth: "calc(100vw - 20px)", maxHeight: "calc(100dvh - 16px)", overflow: "auto", gap: "20px" }}
        >
          <ModalClose aria-label="Close" />
          <DialogTitle level="h3">{company ? "Edit company" : "Add company"}</DialogTitle>
          <FormControl error={!!wrong.name}>
            <FormLabel>Name</FormLabel>
            <Input
              value={name}
              autoComplete="off"
              slotProps={{ input: { maxLength: 60 } }}
              onChange={(event) => {
                setName(event.target.value);
                setWrong({ logo: wrong.logo });
              }}
            />
            {wrong.name && <FormHelperText role="alert">{wrong.name}</FormHelperText>}
          </FormControl>
          <div role="group" aria-label="Logo">
            <p className="mb-1.5 text-sm font-medium">Logo</p>
            <div className={`h-28 overflow-hidden rounded-lg border px-3 ${LOGO}`}>
              {logo ? <Mark key={picture?.src} name={name} logo={logo} src={picture?.src} /> : <span className="text-sm text-gray-600">Without a logo the name is shown.</span>}
            </div>
            <input ref={file} type="file" accept="image/*" hidden onChange={choose} />
            <div className="mt-2.5 flex gap-2">
              <Button variant="outlined" color="neutral" className="max-md:min-h-[44px]" disabled={busy} onClick={() => file.current?.click()}>
                {logo ? "Change logo" : "Choose logo"}
              </Button>
              {logo && (
                <Button variant="plain" color="neutral" className="max-md:min-h-[44px]" disabled={busy} onClick={() => setPicture(null)}>
                  Remove logo
                </Button>
              )}
            </div>
            {wrong.logo && (
              <p role="alert" className="mt-2 text-sm text-red-600">
                {wrong.logo}
              </p>
            )}
          </div>
          {wrong.all && (
            <Alert color="danger" role="alert">
              {wrong.all}
            </Alert>
          )}
          <div className="flex items-center justify-between gap-3 max-md:flex-col-reverse max-md:items-stretch">
            {company ? (
              <Button variant="plain" color="danger" className="max-md:min-h-[44px] md:-ml-3" disabled={busy} onClick={() => setRemoving(true)}>
                Remove company
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" className="max-md:min-h-[44px]" loading={busy}>
              {company ? "Save" : "Add company"}
            </Button>
          </div>
        </ModalDialog>
      </Modal>
      {removing && (
        <Confirm yes="Remove" danger onYes={remove} onClose={() => setRemoving(false)}>
          Remove <b>{company?.name}</b> from the website and the login page?
        </Confirm>
      )}
    </>
  );
}
