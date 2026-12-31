"use client";
import SnowText from "@/app/snow/SnowText";
import { editEmailTemplate, getEmailTemplate } from "@/app/actions/api";
import { getAuthAdmin } from "@/app/actions/cookie";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { Button, Snackbar } from "@mui/joy";
import React, { useEffect } from "react";

function SendEmails() {
  const [subject, setSubject] = React.useState("");
  const [content, setContent] = React.useState("");
  const [token, setToken] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState("");

  useEffect(() => {
    getAuthAdmin().then((auth) => {
      if (auth) setToken(auth.value);
    });
  }, []);
  useEffect(() => {
    if (token !== "") {
      setLoading(true);
      getEmailTemplate(token, "welcome")
        .then((result) => {
          console.log(result);
          setSubject(result.subject);
          setContent(result.content);
          setLoading(false);
        })
        .catch(() => {
          setLoading(false);
          console.log("error getting template");
        });
      console.log(subject, content);
    }
  }, [token]);

  function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (sayViewOnly()) return;
    setLoading(true);
    editEmailTemplate(token, "welcome", content, subject)
      .then((result) => {
        setMessage(result.message);
        setLoading(false);
      })
      .catch((error) => {
        setMessage("Something went wrong, Please try again later!");
        setLoading(false);
      });
  }
  return (
    <div className="w-[700px] mx-auto pt-10 px-10 max-md:w-full">
      <h1 className="text-3xl font-semibold text-slate-800"><SnowText>Welcome email</SnowText> </h1>
      <form className=" mx-auto" onSubmit={handleEdit}>
        <div className=" mt-[40px] space-y-2 ">
          <div className="flex flex-col">
            <label htmlFor="sendEmail">Email</label>
            <input
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
              }}
              type="text"
              name="sendEmail"
              placeholder="Subject"
              id="sendEmail"
              className="border-2 mt-2 bg-white focus:outline-[#1A80E5] rounded-lg p-3"
            />
          </div>
          <div className="flex mt-5 flex-col">
            <textarea
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
              }}
              name="guestCompany"
              rows={8}
              placeholder="Write a message here...."
              id="guestCompany"
              className="border-2 mt-2 focus:outline-[#1A80E5] rounded-lg p-4 bg-gray-100"
            />
          </div>
        </div>
        <Button loading={loading} fullWidth className="mt-4" type="submit">
          Edit Template
        </Button>
      </form>
      <Snackbar open={message !== ""} autoHideDuration={5000} onClose={() => setMessage("")}>
        {message}
      </Snackbar>
    </div>
  );
}

export default SendEmails;
