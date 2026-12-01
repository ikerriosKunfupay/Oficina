"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import {
  drawOffice, floorHeight, floorWidth, markerPosition, meetingPosition, workflowRoles, type WorkflowRole,
} from "./floor-plan";
import { officeHref } from "@/lib/office-day";

type Agent = { id: string; name: string; nickname: string | null; workflow_role: string | null };
type Step = { agent_id: string; status: string };

const stepLabels: Record<string, string> = {
  idle: "Disponible",
  waiting: "En espera",
  queued: "En cola",
  running: "Trabajando",
  completed: "Entregado",
  failed: "Error",
};

const assignments: Record<WorkflowRole, string> = {
  analyst: "Prepara el análisis",
  editor: "Redacta el borrador",
  reviewer: "Comprueba la entrega",
};

export function OfficeFloor({
  agents, steps, selectedAgentId, taskId, day, historic, activity,
}: {
  agents: Agent[];
  steps: Step[];
  selectedAgentId?: string;
  taskId?: string;
  day: string;
  historic: boolean;
  activity: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stations = workflowRoles.flatMap((role) => {
    const agent = agents.find((item) => item.workflow_role === role);
    if (!agent) return [];
    const step = steps.find((item) => item.agent_id === agent.id);
    return [{ agent, role, status: step?.status ?? "idle" }];
  });
  const activeRoles = stations.filter((station) => station.status === "running").map(({ role }) => role).join(",");

  useEffect(() => {
    if (canvas.current) drawOffice(canvas.current, activeRoles ? activeRoles.split(",") as WorkflowRole[] : []);
  }, [activeRoles]);

  function agentHref(agentId: string) {
    return officeHref({ day, agentId, taskId, anchor: "agente" });
  }

  return (
    <section className="office-overview" id="plano" aria-labelledby="office-floor-title">
      <div className="office-map">
        <header className="map-header">
          <h2 id="office-floor-title">Plano de la oficina</h2>
          <span>{taskId ? "Encargo abierto" : "Vista general"}</span>
        </header>
        <div className="floor-visual">
          <canvas ref={canvas} width={floorWidth * 2} height={floorHeight * 2} aria-hidden="true" />
          <span className="meeting-marker" style={meetingPosition()}>Sala de reuniones</span>
          {stations.map(({ agent, role, status }) => (
            <Link key={agent.id} href={agentHref(agent.id)} style={markerPosition(role)}
              className={`desk-marker ${role} ${status}`}
              aria-label={`Abrir puesto de ${agent.name}${agent.nickname ? ` (${agent.nickname})` : ""}, ${stepLabels[status]}`}
              title={agent.nickname ? `${agent.nickname} · ${agent.name}` : agent.name}
              aria-current={agent.id === selectedAgentId ? "true" : undefined}>
              <span className="desk-light" aria-hidden="true" />
              <span className="desk-copy">
                <strong>{agent.nickname || agent.name}</strong>
                <small>{agent.nickname ? `${agent.name} · ${stepLabels[status]}` : stepLabels[status]}</small>
              </span>
            </Link>
          ))}
        </div>
      </div>
      <div className="office-sidecar">
        {activity}
        <aside className="office-flow" aria-labelledby="office-flow-title">
        <h2 id="office-flow-title">Flujo de trabajo</h2>
        {historic && <p className="workflow-note">Este encargo se creó antes del registro por agente.</p>}
        <ol aria-live="polite">
          {stations.map(({ agent, role, status }) => (
            <li key={agent.id} className={status}>
              <Link href={agentHref(agent.id)} aria-current={agent.id === selectedAgentId ? "true" : undefined}>
                <span className="workflow-indicator" aria-hidden="true" />
                <span className="workflow-agent">
                  <strong>{agent.name}</strong>
                  {agent.nickname && <span className="workflow-nickname">{agent.nickname}</span>}
                  <span>{assignments[role]}</span>
                </span>
                <span className="workflow-status">{stepLabels[status]}</span>
              </Link>
            </li>
          ))}
        </ol>
        </aside>
        <section className="office-legend" aria-labelledby="office-legend-title">
          <h2 id="office-legend-title">Estados del plano</h2>
          <ul>
            <li><i className="agent-status-dot running" aria-hidden="true" />Trabajando</li>
            <li><i className="agent-status-dot completed" aria-hidden="true" />Entregado</li>
            <li><i className="agent-status-dot waiting" aria-hidden="true" />En espera</li>
            <li><i className="agent-status-dot" aria-hidden="true" />Disponible</li>
            <li><i className="agent-status-dot failed" aria-hidden="true" />Error</li>
          </ul>
        </section>
      </div>
    </section>
  );
}
