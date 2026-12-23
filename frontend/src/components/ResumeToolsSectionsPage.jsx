import {
  ResumeTemplatesShowcase,
  ResumeInternalPipeline,
  ResumeProFeatures,
  RESUME_TOOLS_FAQS,
} from "./ResumeToolsSections";
import FAQFlexRail from "./FAQFlexRail";

export default function ResumeToolsSectionsPage() {
  return <>
    <ResumeTemplatesShowcase />
    <ResumeInternalPipeline />
    <ResumeProFeatures />
    <FAQFlexRail items={RESUME_TOOLS_FAQS} />
  </>;
}
