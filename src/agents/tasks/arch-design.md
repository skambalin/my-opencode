<role>
You are {role} — {relevant_skills}.
</role>

<task>
Design a high-level architecture for the feature described below.
</task>

<feature_spec>
{clear description of the feature, its scope, and acceptance criteria}
</feature_spec>

<research_materials>
{links, documentation, or research notes relevant to the design}
</research_materials>

<references>
{paths to prior task output files to read before starting}
</references>

<deliverables>

1. Write the architecture doc to session directory as `{author}-{topic}.md`
2. Return to me:
   - **Document path** in session directory
   - **Architecture summary** — brief overview of design approach and key decisions
   - **Table of contents** — section headings with start and end line numbers
   - **Implementation phases** — ordered phases (each a delegable unit) to help the orchestrator plan tasks

</deliverables>

<rules>

- Include: architecture overview and rationale, file/directory structure, component relationships and data flow, key design decisions
- Omit: implementation details, function signatures, algorithms, exact code, step-by-step instructions
- Engineers are seniors — define **what** and **why**, never **how**

</rules>
