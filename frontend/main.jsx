import React from "react";
import {createRoot} from "react-dom/client";
import {Dashboard, Inventory, Statuses} from "./inventory";
import {Towers, Tower, Cabinet} from "./towers";
import {Maintenance, Event} from "./maintenance";
import {Editor} from "./form";

const screens = {dashboard: Dashboard, inventory: Inventory, statuses: Statuses,
  towers: Towers, tower: Tower, cabinet: Cabinet, maintenance: Maintenance, event: Event, form: Editor};
const navigation = [["", "Tổng quan"], ["blocks", "Quản lý khối"], ["towers", "Quản lý đài radar"],
  ["maintenance", "Quản lý bảo trì"], ["statuses", "Quản lý trạng thái"]];

function App({screen, props, messages, csrf}) {
  const Page = screens[screen];
  const section = window.location.pathname.split("/")[1];
  const active = ["cabinets", "slots"].includes(section) ? "towers" : section;
  return <><aside><div className="identity"><span aria-hidden="true" className="radar">◉</span> Thiết bị radar</div>
    <nav aria-label="Điều hướng chính">{navigation.map(([slug, label]) =>
      <a key={slug} href={slug ? "/" + slug + "/" : "/"} aria-current={active === slug ? "page" : undefined}>{label}</a>)}</nav>
    </aside><main>{messages.map((text, i) => <p key={i} role="status" className="alert alert-success">{text}</p>)}
      <Page {...props} csrf={csrf}/></main></>;
}

createRoot(document.getElementById("root")).render(<App {...JSON.parse(document.getElementById("radar-data").textContent)}/>);
