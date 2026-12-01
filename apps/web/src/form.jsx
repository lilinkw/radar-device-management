import React from "react";
import {Form, Link, useNavigation} from "react-router";
import {Back, Header} from "./shared";

function Errors({items}) {
  return items.length > 0 && <ul className="errorlist" role="alert">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
}

function Field({field}) {
  const {name, type, label, value, required, choices, errors} = field;
  const props = {name, id: "id_" + name, defaultValue: value ?? "", required, "aria-invalid": errors.length > 0};
  if (type === "hidden") return <><input type="hidden" {...props}/><Errors items={errors}/></>;
  if (type === "checkboxes") return <fieldset><legend>{label}</legend>
    {choices.map(([key, text]) => <label key={key}>
      <input type="checkbox" name={name} value={key} defaultChecked={value.includes(key)}/> {text}
    </label>)}<Errors items={errors}/></fieldset>;
  let input;
  if (type === "select") input = <select {...props}>{choices.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>;
  else if (type === "textarea") input = <textarea {...props} rows={3}/>;
  else input = <input {...props} type={type} maxLength={field.maxLength} min={field.min}/>;
  return <div className="mb-3"><label htmlFor={props.id}>{label}</label>{input}<Errors items={errors}/></div>;
}

export function Editor({title, note, csrf, fields, errors, back}) {
  const saving = useNavigation().state !== "idle";
  return <><Back href={back}>Quay lại</Back><Header title={title}/>
    <Form method="post" className="panel">
      <input type="hidden" name="csrfmiddlewaretoken" value={csrf}/>
      {note && <p>{note}</p>}<Errors items={errors}/>
      {fields.map(field => <Field key={field.name} field={field}/>)}
      <div className="tools"><button type="submit" disabled={saving}>{saving ? "Đang lưu…" : "Xác nhận"}</button><Link to={back}>Hủy</Link></div>
    </Form></>;
}
