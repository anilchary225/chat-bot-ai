export default function RequiredSkillProjection({ analysis }) {
  const target = analysis?.target_projection;
  const required = analysis?.required_skill_projection;
  if (!target && !required?.skills.length) return null;

  return (
    <section className="rt-evidence">
      <h3>ATS target above 80</h3>
      {target && (analysis.score >= target.target ? (
        <p>The current estimate is <strong>{analysis.score}/100</strong>. This draft is above 80.</p>
      ) : (
        <>
          {target.keywords.length > 0 && (
            <p>With the keywords below, the estimate would be <strong>{target.with_keywords}/100</strong> at the current format score. Add a keyword only if it describes your real skills or work. Where options are joined by “or,” one is enough.</p>
          )}
          {target.with_all_keywords < target.target && (
            <p>{target.keywords.length ? "Even with all missing keywords, the estimate reaches" : "Keyword coverage already reaches its maximum. The current estimate is"} <strong>{target.with_all_keywords}/100</strong>. Review the format checks to see what else needs attention.</p>
          )}
          {target.keywords.length > 0 && (
            <ul>{target.keywords.map((term) => <li key={term}><strong>{term}</strong></li>)}</ul>
          )}
        </>
      ))}
      {!!required?.skills.length && (
        <details>
          <summary>Required skills and their individual estimates</summary>
          <p>With all the required skills below, the estimate would be <strong>{required.score}/100</strong> at the current format score.</p>
          <ul>
            {required.skills.map(({ term, score }) => (
              <li key={term} className="rt-evidence-heading">
                <strong>{term}</strong>
                <span>{score}/100 if added on its own</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
