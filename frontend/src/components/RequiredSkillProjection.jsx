export default function RequiredSkillProjection({ analysis }) {
  const projection = analysis?.required_skill_projection;
  if (!projection?.skills.length) return null;

  return (
    <section className="rt-evidence">
      <h3>Missing required skills and estimated score</h3>
      <p>
        Current estimate <strong>{analysis.score}/100</strong>. With all the required skills below,
        the estimated score would be <strong>{projection.score}/100</strong> with the same formatting.
      </p>
      <p>Add a skill only if you’ve used it, and include a short example of your work where possible.</p>
      <ul>
        {projection.skills.map(({ term, score }) => (
          <li key={term} className="rt-evidence-heading">
            <strong>{term}</strong>
            <span>{score}/100 if added on its own</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
