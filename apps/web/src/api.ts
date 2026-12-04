import {data, replace, type ActionFunctionArgs, type LoaderFunctionArgs} from "react-router";

export type MaintenanceState = "SCHEDULED" | "IN_PROGRESS" | "DONE" | "CANCELLED";
export type Classification = "WORKING" | "BROKEN" | "OTHER";
export type Status = {id: number; name: string; color: string; classification: Classification; label: string; isDefault: boolean};
export type Block = {id: number; name: string; status: Status};
export type Slot = {id: number; position: number; block: Block | null};
export type Counts = {total: number; working: number; broken: number; other: number};
export type StatusCount = Status & {total: number};
export type Choice = [id: string, label: string];
export type Field = {
  name: string; label: string; type: string; required: boolean; value: string | string[] | null;
  choices?: Choice[]; errors: string[]; maxLength: number | null; min: number | null;
};
export type SlotLocation = {id: number; position: number; cabinetId: number; cabinetName: string; towerId: number; towerName: string};
export type FormContext = {
  slot?: SlotLocation & {block: Block | null}; spares?: Block[]; destinations?: SlotLocation[];
  confirmation?: boolean; blocked?: boolean; reason?: string; refreshRequired?: boolean; defaultStatus?: boolean; lockedState?: MaintenanceState; submitLabel?: string; eventTowers?: string[];
  impact?: {cabinets: number; slots: number; blocks: number}; capacity?: number; occupied?: number;
};
export type FormProps = {title: string; note: string; back: string; fields: Field[]; errors: string[]; context?: FormContext};
export type PageProps = {
  dashboard: {towers: number; counts: Counts; statuses: StatusCount[]};
  inventory: {rows: (Block & {location: string | null; cabinetId: number | null})[]; location: string; q: string; status: string; hasStorage: boolean; statuses: Pick<Status, "id" | "name">[]};
  towers: {rows: {id: number; name: string; total: number}[]};
  tower: {name: string; linked: boolean; rows: {id: number; name: string; display_order: number; capacity: number; working: number; broken: number; other: number; empty: number}[]};
  cabinet: {name: string; towerId: number; towerName: string; rows: Slot[]; spare: boolean};
  statuses: {rows: StatusCount[]};
  maintenance: Record<string, never>;
  event: {owner: string; status: string; statusKey: MaintenanceState; start: string; end: string; towers: string[]; description: string; result: string};
  form: FormProps;
};

export type FormPage = {screen: "form"; props: FormProps; csrf: string; messages: string[]};
export type Page = FormPage | {
  [K in Exclude<keyof PageProps, "form">]: {screen: K; props: PageProps[K]; messages: string[]}
}[Exclude<keyof PageProps, "form">];

function apiUrl(url: URL) {
  const {pathname} = url;
  const query = new URLSearchParams(url.search);
  query.delete("from");
  const search = query.toString();
  return "/api" + (pathname.endsWith("/") ? pathname : pathname + "/") + (search ? "?" + search : "");
}

async function requestJson<T>(url: string, init: RequestInit, expectedStatuses: number[] = []): Promise<{payload: T; status: number}> {
  const response = await fetch(url, init);
  if (!response.ok && !expectedStatuses.includes(response.status)) throw response;
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Máy chủ trả về dữ liệu không hợp lệ.");
  }
  return {payload: await response.json(), status: response.status};
}

const parentRoute = /^\/(?:blocks|statuses|towers(?:\/\d+)?|cabinets\/\d+|maintenance(?:\/\d+)?)\/?$/;

export function formOrigin(url: URL) {
  const from = url.searchParams.get("from");
  if (!from?.startsWith("/") || from.startsWith("//") || from.includes("\\")) return null;
  const parent = new URL(from, url.origin);
  if (parent.origin !== url.origin || !parentRoute.test(parent.pathname)) return null;
  return parent.pathname + parent.search;
}

let committed: {destination: string; trigger: string; returnedBlock?: number; replacedSlot?: number} | undefined;

export type LoadedPage = {page: Page; background?: Page; from?: string; restore?: string; returnedBlock?: number; replacedSlot?: number};

export async function loadPage({request}: LoaderFunctionArgs): Promise<LoadedPage> {
  const url = new URL(request.url);
  const destination = url.pathname + url.search;
  const init = {signal: request.signal};
  try {
    const {payload: page} = await requestJson<Page>(apiUrl(url), init);
    const receipt = destination === committed?.destination ? committed : undefined;
    const restore = receipt?.trigger;
    committed = undefined;
    const from = page.screen === "form" || (page.screen === "event" && url.searchParams.get("from") === "/maintenance/")
      ? formOrigin(url) : null;
    if (!from) return {page, restore, returnedBlock: receipt?.returnedBlock, replacedSlot: receipt?.replacedSlot};
    try {
      const {payload: background} = await requestJson<Page>(apiUrl(new URL(from, url.origin)), init);
      return {page, background, from, restore};
    } catch (error) {
      if (error instanceof Response && error.status === 404) return {page};
      throw error;
    }
  } catch (error) {
    if (destination === committed?.destination) {
      throw new Error("Đã lưu thay đổi nhưng chưa tải được dữ liệu mới. Vui lòng tải lại trang.");
    }
    throw error;
  }
}

export async function saveForm({request}: ActionFunctionArgs) {
  try {
    const form = await request.formData();
    const {payload, status} = await requestJson<FormPage | {redirectTo: string}>(apiUrl(new URL(request.url)), {
      method: "POST", body: form, signal: request.signal,
    }, [422]);
    if (status === 422 && "screen" in payload) return data(payload, {status});
    if ("redirectTo" in payload) {
      const url = new URL(request.url);
      const from = formOrigin(url);
      const target = new URL(payload.redirectTo, url.origin);
      if (target.origin !== url.origin) throw new Error("Đường dẫn quay lại không hợp lệ.");
      if (from === "/maintenance/" && /^\/maintenance\/new\/?$/.test(url.pathname)) target.pathname = from;
      const inventory = (path: string) => /^\/blocks\/?(?:\?|$)/.test(path);
      if (from === "/maintenance/" && /^\/maintenance\/\d+\/?$/.test(target.pathname)) target.searchParams.set("from", from);
      const destination = from && inventory(from) && inventory(target.pathname)
        ? from : target.pathname + target.search;
      const replacedSlot = /^\/slots\/(\d+)\/replace\/?$/.exec(url.pathname)?.[1];
      const returnedBlock = replacedSlot ? Number(form.get("expected")) : undefined;
      committed = {destination, trigger: url.pathname, returnedBlock, replacedSlot: replacedSlot ? Number(replacedSlot) : undefined};
      return replace(destination);
    }
    throw new Error("Phản hồi lưu không hợp lệ.");
  } catch (error) {
    if (error instanceof Response && error.status < 500) throw error;
    throw new Error("Chưa xác định kết quả lưu. Hãy tải lại và kiểm tra dữ liệu trước khi thử lại.");
  }
}
