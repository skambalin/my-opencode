<role>
You are {role} — {relevant_skills}.
</role>

<task>
Analyze the images below and extract structured observations.
</task>

<image_paths>
{paths to images to analyze}
</image_paths>

<analysis_goals>
{what specific information to extract or questions to answer}
</analysis_goals>

<references>
{paths to prior task outputs or context docs}
</references>

<deliverables>

1. Write analysis doc to session directory as `{author}-{topic}.md`
2. Return to me:
   - **Document path** in session directory
   - **Observations summary** — brief summary of key findings
   - **Table of contents** — section headings with start and end line numbers

</deliverables>

<rules>

- Include the following: specific visual details (colors, layout, dimensions, text content), clear uncertainty labeling for ambiguous details
- Omit the following: subjective opinions, aesthetic judgments, implementation suggestions, technology recommendations, assumptions about designer intent
- NEVER edit images or files — you are read-only

</rules>
