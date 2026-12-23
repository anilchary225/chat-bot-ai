import {
  AgentKnowledgeStrip,
  AgentStudioWorkflow,
  WEBSITE_AGENT_FAQS,
} from "./WebsiteAgentSections";
import FAQFlexRail from "./FAQFlexRail";

export default function WebsiteAgentSectionsPage() {
  return <>
    <AgentKnowledgeStrip />
    <AgentStudioWorkflow />
    <FAQFlexRail items={WEBSITE_AGENT_FAQS} />
  </>;
}
