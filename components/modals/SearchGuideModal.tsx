import { TOPIC_COMMANDS } from "../../features/search/topicCommands";

interface SearchGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchGuideModal({ isOpen, onClose }: SearchGuideModalProps) {
  if (!isOpen) return null;
  const topicCategories = [...new Set(TOPIC_COMMANDS.map((command) => command.category))];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Search Reference Guide</h2>
          <button className="modal-close-btn" type="button" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div className="guide-card">
            <strong>Prefix Tolerant Search</strong>
            <p>Type incomplete prefixes without failing:</p>
            <code>exod 3:14</code> or <code>exo 3:14</code> &rarr; Exodus 3:14
          </div>

          <div className="guide-card">
            <strong>Chinese Traditional &amp; Catholic Shorthand</strong>
            <p>Supports both Sigao (思高) and Union (和合本) abbreviations:</p>
            <p><code>若一 1:9</code> &rarr; 1 John 1:9 (若望一书)</p>
            <p><code>格前 13:4-7</code> &rarr; 1 Corinthians 13:4-7 (格林多前书)</p>
            <p><code>创 1:1</code> &rarr; Genesis 1:1 (创世纪)</p>
          </div>

          <div className="guide-card">
            <strong>Chained Passages</strong>
            <p>Chain chapters &amp; verses sharing the preceding book:</p>
            <code>John 3:16, 15:5</code> or <code>若望 3:16, 15:5</code>
          </div>

          <div className="guide-card">
            <strong>Manuscript Target Flags &amp; Dual-Panel Display</strong>
            <p>Open single translations or display two side-by-side using <code>/[language1] [language2]</code> (or <code>@[language]</code>):</p>
            <p><code>John 3:16 /eng sigao</code> &rarr; English (left) and 思高圣经 (right)</p>
            <p><code>John 3:16 @muling</code> &rarr; 牧灵圣经 only</p>
            <p><code>John 3:16 /lat jap</code> &rarr; Vulgate Latin (left) and Shinkyo Japanese (right)</p>
            <p><strong>Supported Language Modifiers:</strong></p>
            <p>&bull; English: <code>eng</code>, <code>en</code>, <code>catholic</code>, <code>catholic_org</code>, <code>english</code></p>
            <p>&bull; English (King James): <code>kjv</code></p>
            <p>&bull; Chinese (思高): <code>sigao</code>, <code>思高</code></p>
            <p>&bull; Chinese (牧灵): <code>muling</code>, <code>牧灵圣经</code></p>
            <p>&bull; Japanese (新共同訳): <code>jap</code>, <code>jpn</code>, <code>ja</code>, <code>shinkyo</code>, <code>japanese</code>, <code>新共同訳</code></p>
            <p>&bull; Latin (Vulgate): <code>lat</code>, <code>la</code>, <code>vulgate</code>, <code>latin</code></p>
            <p>&bull; Original (Greek/Hebrew/Aramaic): <code>ori</code>, <code>orig</code>, <code>original</code>, <code>grk</code>, <code>heb</code></p>
          </div>

          <div className="guide-card">
            <strong>Common Catholic Questions</strong>
            <p>Search a topic using its command or an everyday phrase; slashes, spaces, and hyphens are optional. For example, <code>holy mass</code>, <code>Ten Commandments</code>, or <code>十诫</code>. Topic suggestions appear as you type; selecting one opens its Scripture passages in both reader panels.</p>
            <p>Add one translation shortcut to use it in both panels, or two to choose the left and right translations, for example <code>holy mass eng sigao</code>. Exact topic matches open directly when submitted.</p>
            {topicCategories.map((category) => (
              <section className="topic-guide-category" key={category}>
                <h3>{category}</h3>
                {TOPIC_COMMANDS.filter((command) => command.category === category).map((command) => (
                  <p className="topic-guide-item" key={command.slug}>
                    <code>{command.slug}</code>
                    {command.aliases.length > 0 && (
                      <span> (also {command.aliases.map((alias) => <code key={alias}>{alias}</code>)})</span>
                    )}
                    {" — "}{command.title}.{" "}
                    {command.sources.map((source, index) => (
                      <span key={source.url}>
                        {index > 0 ? "; " : ""}
                        <a href={source.url} rel="noopener noreferrer" target="_blank">
                          {source.title}
                        </a>
                      </span>
                    ))}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}