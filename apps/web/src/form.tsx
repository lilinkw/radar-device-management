import {Box, CalendarDays, CircleAlert, RadioTower, Server, Tags} from "lucide-react";
import {AlertDialog} from "radix-ui";
import {useState} from "react";
import {Form, Link, useLocation, useNavigate, useNavigation} from "react-router";
import type {Field as FieldData, FormProps} from "./api";
import {IconLabel} from "./components/ui/icon-label";
import {Button} from "./components/ui/button";
import {OperationDialog} from "./components/ui/dialog";
import {DestinationField, SlotSummary, SpareField} from "./slot-fields";
import {ColorSwatch, FormLink, Notices} from "./shared";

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
  const [selected, setSelected] = useState(Array.isArray(value) ? value : []);
  const [color, setColor] = useState(/^#[0-9a-f]{6}$/i.test(scalar) ? scalar : "#64748b");
  const a11y = {"aria-invalid": errors.length > 0 || undefined, "aria-describedby": errors.length ? errorId : undefined};
  const props = {name, id, defaultValue: scalar, required, ...a11y};
  const mark = required && <span aria-hidden="true"> *</span>;
  if (type === "hidden") return <><input type="hidden" name={name} value={scalar}/><Errors items={errors} id={errorId}/></>;
  if (type === "checkboxes") return <fieldset {...a11y}><legend>{label}{mark}</legend>
    <div className="check-options">{choices.map(([key, text]) => <label className="check-option" key={key}>
      <input type="checkbox" name={name} value={key} checked={selected.includes(key)}
        onChange={event => setSelected(event.currentTarget.checked ? [...selected, key] : selected.filter(id => id !== key))}/> {text}
    </label>)}</div><small aria-live="polite">Đã chọn {selected.length} đài</small>
    <Errors items={errors} id={errorId}/></fieldset>;
  return <div className={`field field-${name}`}><label htmlFor={id}>{label}{mark}</label>
    {type === "select" ? <select {...props}>{choices.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>
      : type === "textarea" ? <textarea {...props} rows={2} placeholder={name === "result" ? "Nhập kết quả bảo trì" : undefined}/>
      : type === "color" ? <div className="color-field">
          <input {...props} defaultValue={undefined} type="color" value={color} onInput={event => setColor(event.currentTarget.value)}/>
          <span aria-hidden="true">{color.toUpperCase()}</span>
        </div>
      : <input {...props} type={type} maxLength={field.maxLength ?? undefined} min={field.min ?? undefined}/>}
    <Errors items={errors} id={errorId}/>
  </div>;
}

const editorIcons = {blocks: Box, slots: Box, towers: RadioTower, cabinets: Server, maintenance: CalendarDays, statuses: Tags};

const slotCopy: Record<string, [string, string]> = {
  "create-block": ["Thêm khối mới", "Thêm khối tại vị trí"],
  install: ["Lắp đặt khối từ kho", "Lắp đặt"],
  replace: ["Thay thế khối", "Xác nhận thay thế"],
  remove: ["Tháo về kho", "Tháo về kho"],
  transfer: ["Chuyển khối", "Chuyển khối"],
};
const actionCopy: Record<string, [string, string]> = {
  "blocks/new": ["Thêm khối vào kho", "Thêm khối"],
  "blocks/edit": ["Chỉnh sửa khối", "Lưu thay đổi"],
  "blocks/delete": ["Xóa khối khỏi kho?", "Xóa khối"],
  "towers/new": ["Thêm đài radar", "Thêm đài"],
  "towers/edit": ["Chỉnh sửa đài radar", "Lưu thay đổi"],
  "towers/delete": ["Xóa đài radar?", "Xóa đài"],
  "cabinets/new": ["Thêm tủ thiết bị", "Thêm tủ"],
  "cabinets/edit": ["Chỉnh sửa tủ thiết bị", "Lưu thay đổi"],
  "cabinets/delete": ["Xóa tủ?", "Xóa tủ"],
  "cabinets/resize": ["Thay đổi sức chứa", "Lưu sức chứa"],
  "cabinets/transfer": ["Chuyển tủ thiết bị", "Chuyển tủ"],
  "statuses/new": ["Thêm trạng thái", "Thêm trạng thái"],
  "statuses/edit": ["Chỉnh sửa trạng thái", "Lưu thay đổi"],
  "statuses/delete": ["Xóa trạng thái tùy chỉnh?", "Xóa trạng thái"],
  "maintenance/new": ["Tạo lịch bảo trì", "Lưu lịch bảo trì"],
  "maintenance/edit": ["Chỉnh sửa / đổi lịch bảo trì", "Lưu lịch bảo trì"],
};

export function Editor({title, note, csrf, fields, errors, back, context, from, invalid = false}: FormProps &
  {csrf: string; from?: string; invalid?: boolean}) {
  const {pathname, search} = useLocation();
  const navigate = useNavigate();
  const saving = useNavigation().state !== "idle";
  const [refresh, setRefresh] = useState(0);
  const [blockChoice, setBlockChoice] = useState(String(fields.find(field => field.name === "block")?.value ?? ""));
  const statusColor = fields.find(field => field.name === "color");
  const [preview, setPreview] = useState({
    name: String(fields.find(field => field.name === "name")?.value ?? ""),
    color: String(statusColor?.value ?? ""),
    classification: String(fields.find(field => field.name === "classification")?.value ?? "OTHER"),
  });
  const parts = pathname.split("/").filter(Boolean);
  const action = parts.at(-1) ?? "";
  const area = parts.at(-2) === "cabinets" ? "cabinets" : parts[0];
  const mode = new URLSearchParams(search).get("mode");
  const maintenance = area === "maintenance";
  const completing = maintenance && mode === "complete";
  const calendarParent = from === "/maintenance/";
  const returnTo = calendarParent && back !== "/maintenance/" ? back + "?from=/maintenance/" : from ?? back;
  const confirmation = context?.confirmation ?? false;
  const noSpare = context?.spares?.length === 0;
  const slot = context?.slot;
  const icon = noSpare || context?.blocked ? CircleAlert
    : slot ? Server : editorIcons[area as keyof typeof editorIcons];
  const tone = noSpare || context?.blocked || action === "remove" || mode === "cancel" ? "amber"
    : confirmation ? "red" : slot || ["towers", "cabinets", "statuses"].includes(area) ? "plum" : "blue";
  const noCandidates = noSpare || context?.destinations?.length === 0;
  const unavailable = context?.blocked || context?.refreshRequired || noCandidates;
  const position = String(slot?.position ?? "").padStart(2, "0");
  const copy = slot ? slotCopy[action] : actionCopy[`${area}/${action}`];
  let [heading, submitLabel] = copy ?? [title, confirmation ? "Xác nhận" : "Lưu"];
  let description = note;
  if (slot && action === "replace") heading = `Thay thế khối tại vị trí ${position}`;
  if (slot && action === "create-block") heading = `Thêm khối mới tại vị trí ${position}`;
  if (slot && action === "remove" && slot.block) {
    heading = `Tháo ${slot.block.name} về kho?`;
    description = `${slot.cabinetName} · vị trí ${position}. Khối giữ nguyên trạng thái. Tủ có thể không hoạt động chính xác sau khi tháo khối.`;
  }
  if (slot && action === "replace" && noSpare) heading = "Không có khối thay thế";
  if (slot && action === "install" && noSpare) heading = "Chưa thể lắp từ kho";
  if (slot && ["replace", "install"].includes(action)) description = "";
  if (area === "blocks" && action === "new") description = "Tạo một bản ghi thiết bị vật lý trong kho chung.";
  if (area === "blocks" && action === "edit") description = "Giữ nguyên vị trí hiện tại của khối.";
  if (area === "statuses" && context?.defaultStatus) heading = "Chỉnh sửa trạng thái mặc định";
  if (completing) heading = "Hoàn thành bảo trì";
  if (mode === "cancel") {
    heading = "Hủy lịch bảo trì?";
    description = "Lịch sẽ chuyển sang Đã hủy và vẫn xuất hiện trên lịch tháng.";
  }
  if (confirmation && action === "delete") {
    const record = title.split(" · ").slice(1).join(" · ");
    if (area === "blocks") description = `${record} sẽ bị xóa vĩnh viễn khỏi kho. Thao tác này giảm tổng số khối đi 1.`;
    if (area === "towers" && record) heading = context?.blocked ? `Không thể xóa ${record}` : `Xóa ${record}?`;
    if (area === "cabinets" && record) heading = `Xóa ${record.split(" / ").at(-1)}?`;
  }
  if (description === heading) description = "";
  submitLabel = context?.submitLabel ?? submitLabel;

  const close = () => {
    if (!saving) void navigate(returnTo, {replace: true, state: {restore: pathname}});
  };
  const cancelLabel = context?.blocked || noSpare ? "Đóng" : confirmation ? "Hủy" : "Quay lại";
  const cancel = from
    ? confirmation ? <AlertDialog.Cancel asChild><Button type="button" variant="outline" disabled={saving}>{cancelLabel}</Button></AlertDialog.Cancel>
      : <Button type="button" variant="outline" onClick={close} disabled={saving}>{cancelLabel}</Button>
    : <Button asChild variant="outline"><Link to={returnTo}>{cancelLabel}</Link></Button>;

  const body = <Form method="post" action={pathname + search} className="editor"
    onInput={event => {
      const input = event.target;
      if (statusColor && input instanceof HTMLInputElement && input.name === "color") {
        const color = input.value;
        setPreview(previous => ({...previous, color}));
      }
    }}
    onChange={event => {
      const input = event.target;
      if (statusColor && (input instanceof HTMLInputElement || input instanceof HTMLSelectElement)) {
        if (["name", "classification"].includes(input.name)) setPreview(prev => ({...prev, [input.name]: input.value}));
      }
    }}
    onSubmit={event => { if (saving || unavailable || (context?.spares && !blockChoice)) event.preventDefault(); }}>
    <input type="hidden" name="csrfmiddlewaretoken" value={csrf}/>
    <div className={`editor-fields${maintenance && !completing ? " two-column" : ""}`} key={refresh}>
      <Errors items={errors}/>
      {context?.reason && <div role="alert" className="errorlist">{context.reason}</div>}
      {context?.impact && !context.blocked && <p className="muted">Ảnh hưởng: {context.impact.cabinets} tủ • {context.impact.slots} vị trí • {context.impact.blocks} khối</p>}
      {context?.capacity !== undefined && <div className="field-summary"><small>{action === "resize" ? "Sức chứa hiện tại" : "Sức chứa"}</small>
        {context.capacity} vị trí</div>}
      {slot && !confirmation && !noSpare && <SlotSummary slot={slot}
        label={action === "replace" ? "Vị trí thay thế" : action === "transfer" ? "Khối và vị trí nguồn" : "Vị trí đích"}
        showBlock={action === "transfer"}/>}
      {completing && <div className="field-summary"><small>Đài radar</small>{context?.eventTowers?.join(", ")}</div>}
      {noSpare && <><div className="editor-callout warning"><strong>Kho không có khối hoạt động</strong>
        <p>{action === "replace" ? "Bạn vẫn có thể tháo khối hiện tại về kho."
          : "Thêm khối vào kho hoặc cập nhật trạng thái của khối đã sửa trước khi lắp."}</p></div>
        {slot && action === "replace" && <div><FormLink to={`/slots/${slot.id}/remove/?from=${encodeURIComponent(from ?? back)}`}>Tháo khối về kho</FormLink></div>}
      </>}
      {fields.map(field => {
        const errorId = `id_${field.name}_errors`;
        if (field.name === "classification" && context?.defaultStatus) {
          return <div className="field" key={field.name}><label htmlFor="id_classification">{field.label} *</label>
            <input type="hidden" name="classification" value="OTHER"/>
            <input id="id_classification" value="Khác" disabled readOnly/>
            <small>Trạng thái mặc định giữ phân loại Khác.</small><Errors items={field.errors} id={errorId}/></div>;
        }
        if (field.name === "block" && context?.spares) return <div className={noSpare ? "hidden" : "field"} key={field.name}>
          <SpareField field={field} spares={context.spares} outgoing={slot?.block} position={position} onSelect={setBlockChoice}/>
          <Errors items={field.errors} id={errorId}/>
        </div>;
        if (field.name === "destination" && context?.destinations) return <div className="field destination-fields" key={field.name}>
          <DestinationField field={field} destinations={context.destinations}/>
          <Errors items={field.errors} id={errorId}/>
        </div>;
        const names: Record<string, string> = {
          blocks: "Tên khối", towers: "Tên đài radar", cabinets: "Tên tủ", slots: "Tên khối",
        };
        const label = field.name === "name" ? names[area] ?? field.label
          : field.name === "capacity" ? (action === "resize" ? "Sức chứa mới" : "Sức chứa")
          : field.name === "description" ? "Mô tả"
          : field.name === "result" && completing ? "Kết quả bảo trì" : field.label;
        const errors = field.name === "name" && (area === "blocks" || area === "slots")
          ? field.errors.map(error => error === "Tên này đã được sử dụng." ? "Tên khối đã tồn tại. Vui lòng nhập tên khác." : error)
          : field.errors;
        return <Field key={field.name} field={{...field, label, errors}}/>;
      })}
      {!noSpare && action === "install" && <div className="editor-callout">
        <strong>Chỉ chọn khối thuộc phân loại Hoạt động</strong><p>Kiểm tra tương thích của khối với tủ trước khi xác nhận.</p>
      </div>}
      {!noSpare && action === "replace" && <div className="editor-callout">
        <strong>Xác nhận thay thế trong một thao tác</strong><p>Hai khối giữ nguyên trạng thái. Tổng kiểm kê không đổi.</p>
      </div>}
      {slot && action === "transfer" && <div className="editor-callout">
        <strong>Tổng kiểm kê giữ nguyên</strong><p>Chỉ chuyển khối hoạt động tới vị trí khác đang trống.</p>
      </div>}
      {completing && <div className="editor-callout success">
        <strong>Trạng thái sau khi lưu</strong><p>Hoàn thành. Lịch tiếp tục hiển thị trên tháng.</p>
      </div>}
      {statusColor && <div className="status-preview"><small>Xem trước</small>
        <span className="status-pill" data-tone={preview.classification.toLowerCase()}>
          <ColorSwatch color={preview.color}/>
          {preview.name.trim() || "Tên trạng thái"}
        </span>
      </div>}
    </div>
    <div className="editor-footer">
      {cancel}
      {context?.refreshRequired && !context.blocked && <Button type="button" variant="outline" disabled={saving}
        onClick={() => { setRefresh(value => value + 1); setBlockChoice(""); void navigate(pathname + search, {replace: true}); }}>
        Tải lại để xác nhận
      </Button>}
      {!context?.blocked && !context?.refreshRequired && !noSpare && <Button type="submit"
        disabled={saving || noCandidates || Boolean(context?.spares && !blockChoice)}
        variant={confirmation ? "destructive" : "default"}>{saving ? "Đang lưu…" : submitLabel}</Button>}
      {invalid && <span className="sr-only" role="status">Biểu mẫu có lỗi.</span>}
    </div>
  </Form>;

  const width = completing ? "detail" : maintenance ? "wide" : slot || ["resize", "transfer"].includes(action) ? "compact" : "form";
  return from ? <OperationDialog icon={icon} tone={tone} destructive={confirmation}
    title={heading} description={description} saving={saving} close={close} width={width}>{body}</OperationDialog>
    : <section className={`panel detail-panel ${confirmation ? "compact" : width}`}>
      <h1 tabIndex={-1}>{icon ? <IconLabel icon={icon} tone={tone} heading>{heading}</IconLabel> : heading}</h1><Notices/>{description && <p className="muted">{description}</p>}{body}
    </section>;
}
