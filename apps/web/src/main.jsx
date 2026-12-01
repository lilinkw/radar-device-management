import React from "react";
import {createRoot} from "react-dom/client";
import {
  createBrowserRouter, data, isRouteErrorResponse, Link, Outlet, replace,
  useActionData, useLoaderData, useLocation, useRouteError,
} from "react-router";
import {RouterProvider} from "react-router/dom";
import {Dashboard, Inventory, Statuses} from "./inventory";
import {Towers, Tower, Cabinet} from "./towers";
import {Event} from "./maintenance";
import {Editor} from "./form";
import "../vendor/bootstrap.css";
import "./app.css";

const navigation = [["", "Tổng quan"], ["blocks", "Quản lý khối"], ["towers", "Quản lý đài radar"],
  ["maintenance", "Quản lý bảo trì"], ["statuses", "Quản lý trạng thái"]];

function Layout() {
  const section = useLocation().pathname.split("/")[1];
  const active = ["cabinets", "slots"].includes(section) ? "towers" : section;
  return <><aside><div className="identity"><span aria-hidden="true" className="radar">◉</span> Thiết bị radar</div>
    <nav aria-label="Điều hướng chính">{navigation.map(([slug, label]) =>
      <Link key={slug} to={slug ? "/" + slug + "/" : "/"} aria-current={active === slug ? "page" : undefined}>{label}</Link>)}</nav>
    </aside><main><Outlet/></main></>;
}

function apiUrl(requestUrl) {
  const {pathname, search} = new URL(requestUrl);
  return "/api" + (pathname.endsWith("/") ? pathname : pathname + "/") + search;
}

async function loadPage({request}) {
  const response = await fetch(apiUrl(request.url), {signal: request.signal});
  if (!response.ok) throw response;
  return response.json();
}

async function saveForm({request}) {
  const response = await fetch(apiUrl(request.url), {
    method: "POST", body: await request.formData(), signal: request.signal,
  });
  if (response.status === 422) return data(await response.json(), {status: 422});
  if (!response.ok) throw response;
  const {redirectTo} = await response.json();
  return replace(redirectTo);
}

function Screen({Page}) {
  const loaded = useLoaderData();
  const submission = useActionData();
  const {pathname} = useLocation();
  const {props, messages, csrf} = submission ?? loaded;
  return <>{messages.map((text, i) => <p key={i} role="status" className="alert alert-success">{text}</p>)}
    <Page key={pathname} {...props} csrf={csrf}/></>;
}

function RouteError() {
  const error = useRouteError();
  const {pathname, search} = useLocation();
  if (isRouteErrorResponse(error) && error.status === 404) return <h1>Không tìm thấy trang</h1>;
  return <><h1>Không thể xử lý yêu cầu</h1>
    <Link to={pathname + search}>Tải lại trang</Link></>;
}

function screen(path, Page) {
  return {
    path,
    loader: loadPage,
    action: Page === Editor ? saveForm : undefined,
    element: <Screen Page={Page}/>,
  };
}

const forms = [
  "blocks/new", "blocks/:id/edit", "blocks/:id/delete",
  "towers/new", "towers/:id/edit", "towers/:id/delete", "towers/:id/cabinets/new",
  "cabinets/:id/edit", "cabinets/:id/resize", "cabinets/:id/transfer", "cabinets/:id/delete",
  "statuses/new", "statuses/:id/edit", "statuses/:id/delete",
  "maintenance/new", "maintenance/:id/edit", "maintenance/:id/status",
  ...["create-block", "install", "remove", "replace", "transfer"].map(action => "slots/:id/" + action),
];

const router = createBrowserRouter([{
  path: "/",
  Component: Layout,
  hydrateFallbackElement: <main aria-busy="true">Đang tải…</main>,
  children: [{
    ErrorBoundary: RouteError,
    children: [
      screen("/", Dashboard), screen("blocks", Inventory), screen("towers", Towers),
      screen("towers/:id", Tower), screen("cabinets/:id", Cabinet), screen("statuses", Statuses),
      {
        path: "maintenance",
        loader: loadPage,
        lazy: async () => {
          const {Maintenance} = await import("./calendar");
          return {element: <Screen Page={Maintenance}/>};
        },
      },
      screen("maintenance/:id", Event),
      ...forms.map(path => screen(path, Editor)),
      {path: "*", element: <h1>Không tìm thấy trang</h1>},
    ],
  }],
}]);

createRoot(document.getElementById("root")).render(<RouterProvider router={router}/>);
