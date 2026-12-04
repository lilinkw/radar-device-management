import {AlertDialog} from "radix-ui";
import {useState} from "react";
import {Form, Link, useLocation, useNavigate, useNavigation} from "react-router";
import type {Field as FieldData, FormProps} from "./api";
import {Button} from "./components/ui/button";
import {OperationDialog} from "./components/ui/dialog";
import {DestinationField, SlotSummary, SpareField} from "./slot-fields";
import {Back, Header, Status} from "./shared";

function Errors({items, id}: {items: string[]; id?: string}) {
  return items.length > 0 && <ul id={id} className="errorlist" role="alert">
    {items.map((item, i) => <li key={i}>{item}</li>)}
  </ul>;
}

function Field({field}: {field: FieldData}) {
  const {name, type, label, value, required, choices = [], errors} = field;
  const id = "id_" + name;
  const errorId = id + "_errors";
  const scalar = typeof value === "string" ? value : "";
  const a11y = {"aria-invalid": errors.length > 0 || undefined, "aria-describedby": errors.length ? errorId : undefined};
  const props = {name, id, defaultValue: scalar, required, ...a11y};
  if (type === "hidden") return <><input type="hidden" {...props}/><Errors items={errors} id={errorId}/></>;
  if (type === "checkboxes") return <fieldset {...a11y}><legend>{label}</legend>
    {choices.map(([key, text]) => <label className="check-option" key={key}>
      <input type="checkbox" name={name} value={key} defaultChecked={Array.isArray(value) && value.includes(key)}/> {text}
    </label>)}<Errors items={errors} id={errorId}/></fieldset>;
  return <div className="field"><label htmlFor={id}>{label}</label>
    {type === "select" ? <select {...props}>{choices.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>
      : type === "textarea" ? <textarea {...props} rows={3}/>
      : <input {...props} type={type} maxLength={field.maxLength ?? undefined} min={field.min ?? undefined}/>}
    <Errors items={errors} id={errorId}/>
  </div>;
}

export function Editor({title, note, csrf, fields, errors, back, context, from, invalid = false}: FormProps &
  {csrf: string; from?: string; invalid?: boolean}) {
  const {pathname, search} = useLocation();
  const navigate = useNavigate();
  const saving = useNavigation().state !== "idle";
  const [refresh, setRefresh] = useState(0);
  const statusColor = fields.find(field => field.name === "color");
  const [preview, setPreview] = useState(String(statusColor?.value ?? ""));
  const noCandidates = context?.spares?.length === 0 || context?.destinations?.length === 0;
  const unavailable = context?.blocked || context?.refreshRequired || noCandidates;
  const returnTo = from ?? back;
  const confirmation = context?.confirmation ?? false;
  const heading = context?.slot ? title.split(" · ")[0] : title;
  const close = () => {
    if (!saving) void navigate(returnTo, {replace: true, state: {restore: pathname}});
  };
  const cancel = from
    ? confirmation ? <AlertDialog.Cancel asChild><Button type="button" variant="outline" disabled={saving}>Hủy</Button></AlertDialog.Cancel>
      : <Button type="button" variant="outline" onClick={close} disabled={saving}>Hủy</Button>
    : <Button asChild variant="outline"><Link to={returnTo}>Hủy</Link></Button>;
  const body = <Form method="post" action={pathname + search} className={from ? "editor" : "editor panel"}
    onChange={event => {
      if (event.target instanceof HTMLInputElement && event.target.name === "color") setPreview(event.target.value);
    }}
    onSubmit={event => { if (saving || unavailable) event.preventDefault(); }}>
    <input type="hidden" name="csrfmiddlewaretoken" value={csrf}/>
    <div className="editor-fields" key={refresh}>
      {!from && note && <p>{note}</p>}
      <Errors items={errors}/>
      {context?.reason && <p role="alert" className="errorlist">{context.reason}</p>}
      {context?.impact && <p>{context.impact.cabinets} tủ · {context.impact.slots} vị trí · {context.impact.blocks} khối về kho</p>}
      {context?.capacity !== undefined && <p>{context.occupied} / {context.capacity} vị trí đang có khối.</p>}
      {context?.slot && <SlotSummary slot={context.slot}/>}
      {context?.slot?.block && !context.spares &&
        <p><strong>{context.slot.block.name}</strong> <Status status={context.slot.block.status}/></p>}
      {fields.map(field => {
        const errorId = `id_${field.name}_errors`;
        if (field.name === "classification" && context?.defaultStatus) {
          return <div className="field" key={field.name}><span className="font-semibold">{field.label}</span>
            <input type="hidden" name="classification" value="OTHER"/>
            <p>Khác · Mặc định</p><Errors items={field.errors} id={errorId}/></div>;
        }
        if (field.name === "status" && context?.lockedState) {
          return <div className="field" key={field.name}><span className="font-semibold">{field.label}</span>
            <input type="hidden" name="status" value={context.lockedState}/>
            <p>{field.choices?.find(([id]) => id === context.lockedState)?.[1]}</p>
            <Errors items={field.errors} id={errorId}/></div>;
        }
        if (field.name === "block" && context?.spares) return <div className="field" key={field.name}>
          <SpareField field={field} spares={context.spares} outgoing={context.slot?.block}/>
          <Errors items={field.errors} id={errorId}/>
        </div>;
        if (field.name === "destination" && context?.destinations) return <div className="field" key={field.name}>
          <DestinationField field={field} destinations={context.destinations}/>
          <Errors items={field.errors} id={errorId}/>
        </div>;
        return <Field key={field.name} field={field}/>;
      })}
      {statusColor && <p><span aria-hidden="true" className="dot" style={{background: preview}}/>Xem trước màu trạng thái</p>}
    </div>
    <div className="editor-footer">
      {cancel}
      {context?.refreshRequired && !context.blocked && <Button type="button" variant="outline" disabled={saving}
        onClick={() => { setRefresh(value => value + 1); void navigate(pathname + search, {replace: true}); }}>
        Tải lại để xác nhận
      </Button>}
      {!context?.blocked && !context?.refreshRequired && <Button type="submit" disabled={saving || noCandidates}
        variant={confirmation ? "destructive" : "default"}>{saving ? "Đang lưu…" : context?.submitLabel ?? (confirmation ? "Xác nhận" : "Lưu")}</Button>}
      {invalid && <span className="sr-only" role="status">Biểu mẫu có lỗi.</span>}
    </div>
  </Form>;

  return from ? <OperationDialog destructive={confirmation} title={heading} description={note} saving={saving} close={close}>{body}</OperationDialog>
    : <><Back href={returnTo}>Quay lại</Back><Header title={heading}/>{body}</>;
}
