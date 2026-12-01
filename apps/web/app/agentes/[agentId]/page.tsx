import { loadAgentProfile } from "@/server/agent-profile";
import { AgentProfile } from "@/ui/agent-profile";

export default async function AgentPage({
  params, searchParams,
}: PageProps<"/agentes/[agentId]">) {
  const [{ agentId }, filters] = await Promise.all([params, searchParams]);
  return <AgentProfile detail={await loadAgentProfile(agentId, filters)} />;
}
