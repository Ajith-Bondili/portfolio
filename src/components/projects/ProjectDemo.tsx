import { useState } from "react";
import MotionDemo from "./MotionDemo";
import "./demos.css";

function Interview() {
  const answers = [
    ["I fixed a bug in my portfolio.", "What did a visitor actually see?"],
    ["My site could greet someone with another visitor’s city.", "Give the interviewer your diagnosis."],
    ["My site could greet someone with another visitor’s city. I traced it to a shared cache and disabled caching for that endpoint.", "How did you check the fix?"],
    ["My site could greet someone with another visitor’s city. I traced it to a shared cache, disabled caching for that endpoint, then verified that repeat requests bypassed the cache.", "Now you’ve shown the problem, your decision and how you verified it."],
  ];
  const [step, setStep] = useState(0);
  return (
    <div className="demo-stage demo-exercise">
      <span>Tell me about a bug you fixed.</span>
      <blockquote>“{answers[step][0]}”</blockquote>
      <span aria-live="polite" className="demo-feedback">{answers[step][1]}</span>
      <button type="button" className="demo-action" onClick={() => setStep((step + 1) % answers.length)}>
        {["add context", "explain the fix", "add the result", "start over"][step]}
      </button>
    </div>
  );
}

const values = [3, 7, 12, 18, 22, 29, 41];

function BinarySearch() {
  const [target, setTarget] = useState(22);
  const [low, setLow] = useState(0);
  const [high, setHigh] = useState(values.length - 1);
  const [message, setMessage] = useState("Start in the middle to rule out half the array.");
  const middle = Math.floor((low + high) / 2);
  const found = low > high;

  function search(index: number) {
    if (index !== middle) {
      setMessage("Pick the middle of the remaining numbers.");
    } else if (values[index] === target) {
      setMessage(`Found ${target} at index ${index}.`);
      setLow(values.length);
    } else if (values[index] < target) {
      setLow(index + 1);
      setMessage(`${values[index]} is too small. Search the right half.`);
    } else {
      setHigh(index - 1);
      setMessage(`${values[index]} is too large. Search the left half.`);
    }
  }

  return (
    <div className="demo-stage demo-exercise">
      <span>Find <strong>{target}</strong> with binary search.</span>
      <div className="search-cells">
        {values.map((value, i) => (
          <button key={value} type="button" className={found && value === target ? "solved" : ""}
            disabled={i < low || i > high} onClick={() => search(i)}>{value}</button>
        ))}
      </div>
      <span aria-live="polite" className="demo-feedback">{message}</span>
      {found && (
        <button type="button" className="demo-action" onClick={() => {
          setTarget(values[(values.indexOf(target) + 4) % values.length]);
          setLow(0);
          setHigh(values.length - 1);
          setMessage("Start in the middle.");
        }}>next number</button>
      )}
    </div>
  );
}

function Clone() {
  const original = "after hours";
  const [title, setTitle] = useState(original);
  const [editing, setEditing] = useState(false);
  return (
    <div className="demo-stage demo-exercise">
      <div className="sample-page">
        <svg viewBox="-100 -100 200 200" aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) => (
            <ellipse key={i} rx="93" ry="45" transform={`rotate(${i * 5})`}
              fill="none" stroke="currentColor" strokeWidth=".8" />
          ))}
        </svg>
        <span>vol. 01</span>
        <strong>{title || "…"}</strong>
      </div>
      {editing ? (
        <div className="clone-fields">
          <input aria-label="Edit cloned headline" value={title} maxLength={22}
            autoFocus onFocus={(event) => event.currentTarget.select()}
            onKeyDown={(event) => { if (event.key.startsWith("Arrow")) event.stopPropagation(); }}
            onChange={(event) => setTitle(event.currentTarget.value)} />
          <button className="demo-action" type="button" onClick={() => {
            setEditing(false);
            setTitle(original);
          }}>reset</button>
        </div>
      ) : (
        <button type="button" className="demo-action" onClick={() => setEditing(true)}>clone & edit headline</button>
      )}
    </div>
  );
}

const fixes = [
  ["Their", "They’re", "They’re means “they are.” Their shows ownership."],
  ["teh", "the", "The last two letters were transposed."],
  ["to", "too", "Too means “also” here. To expresses direction."],
];

function Spelling() {
  const [fixed, setFixed] = useState<number[]>([]);
  function word(index: number) {
    const done = fixed.includes(index);
    return (
      <button type="button" className={done ? "solved" : ""} disabled={done}
        onClick={() => setFixed([...fixed, index])}>{fixes[index][done ? 1 : 0]}</button>
    );
  }
  return (
    <div className="demo-stage demo-exercise">
      <span>Tap the underlined words to fix the sentence.</span>
      <div className="spelling-line">{word(0)} going to {word(1)} hackathon {word(2)}.</div>
      <span className="demo-feedback" aria-live="polite">
        {fixed.length ? fixes[fixed[fixed.length - 1]][2] : "0 of 3 corrected"}
      </span>
      {fixed.length > 0 && <button type="button" className="demo-action" onClick={() => setFixed([])}>reset</button>}
    </div>
  );
}

const colors = ["red", "blue", "green"];
function newRound(previous = -1) {
  const ink = previous < 0 ? Math.floor(Math.random() * 3) : (previous + 1 + Math.floor(Math.random() * 2)) % 3;
  return { ink, word: (ink + 1 + Math.floor(Math.random() * 2)) % 3 };
}

function Stroop() {
  const [round, setRound] = useState(() => newRound());
  const [answers, setAnswers] = useState<boolean[]>([]);
  const finished = answers.length === 3;
  return (
    <div className="demo-stage demo-exercise">
      <span>Pick the ink color. Ignore the word.</span>
      {finished ? (
        <>
          <strong className="stroop-word" role="status">{answers.filter(Boolean).length} / 3</strong>
          <button type="button" className="demo-action" onClick={() => setAnswers([])}>play again</button>
        </>
      ) : (
        <>
          <strong className="stroop-word" style={{ color: `var(--ink-${colors[round.ink]})` }}>
            {colors[round.word]}
          </strong>
          <div className="ink-choices">
            {colors.map((color, index) => (
              <button key={color} type="button" onClick={() => {
                setAnswers([...answers, index === round.ink]);
                setRound(newRound(round.ink));
              }}>{color}</button>
            ))}
          </div>
        </>
      )}
      <span className="demo-feedback" aria-live="polite">
        {!finished && `round ${answers.length + 1}/3`}
        {answers.map((correct, i) => <span key={i}>{correct ? " ✓" : " ×"}</span>)}
      </span>
    </div>
  );
}

const demos = {
  chair: () => <MotionDemo chair />,
  descent: () => <MotionDemo chair={false} />,
  interview: Interview,
  binarySearch: BinarySearch,
  clone: Clone,
  spelling: Spelling,
  stroop: Stroop,
};
export type DemoName = keyof typeof demos;

export default function ProjectDemo({ name }: { name: DemoName }) {
  const Demo = demos[name];
  return <div className="project-demo"><Demo /></div>;
}
