import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import type { DemoName } from "../projects/ProjectDemo";
import WindowShell from "./WindowShell";

const ProjectDemo = lazy(() => import("../projects/ProjectDemo"));

interface LinkItem {
  name: string;
  url: string;
}

interface ProjectItem {
  title: string;
  demo?: DemoName;
  hackathon?: string;
  hackathonWon?: boolean;
  stats?: string;
  date: string;
  meta?: string;
  stack?: string[];
  description: string;
  image?: string;
  video?: string;
  links: LinkItem[];
}

interface ProjectsWindowProps {
  selected: boolean;
  expanded: boolean;
  className?: string;
  projects: ProjectItem[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onOpenItem?: (index: number) => void;
  onClick: () => void;
  onExpand: () => void;
  onClose?: () => void;
}

export default function ProjectsWindow({
  selected,
  expanded,
  className,
  projects,
  activeIndex,
  onSelectIndex,
  onOpenItem,
  onClick,
  onExpand,
  onClose,
}: ProjectsWindowProps) {
  const projectList = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const row = projectList.current?.querySelector<HTMLButtonElement>('[aria-current="true"]');
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [expanded, activeIndex]);

  const activeProject = projects[activeIndex];
  const activeProjectMeta = activeProject.meta;
  const activeProjectSummary = activeProject.description
    .replace(/\s+/g, " ")
    .trim()
    .split(". ")[0];
  const activeProjectLinks = activeProject.links.slice(0, 2);
  const renderLinks = (links: LinkItem[]) => (
    <div className="link-row">
      {links.map((link, index) => (
        <span key={`${link.name}-${link.url}`} className="link-row-item">
          {index > 0 ? (
            <span className="link-separator" aria-hidden="true">
              |
            </span>
          ) : null}
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="minimal-link"
          >
            {link.name}
          </a>
        </span>
      ))}
    </div>
  );

  return (
    <WindowShell
      title="projects"
      selected={selected}
      onClick={onClick}
      onExpand={!expanded ? onExpand : undefined}
      onClose={expanded ? onClose : undefined}
      className={className}
      bodyClassName={expanded ? "expanded-body project-browser" : ""}
    >
      {!expanded ? (
        <div className="list-preview projects-compact-preview">
          <div className="list-preview-meta">
            <p className="list-preview-label">projects</p>
            <span className="list-count-badge">{projects.length} total</span>
          </div>

          <div className="list-scroll-wrap">
            <div className="list-scroll" aria-label="Projects list">
              {projects.map((project, index) => {
                const hasMeta = Boolean(project.meta);

                return (
                  <button
                    type="button"
                    key={project.title}
                    onClick={() => {
                      onSelectIndex(index);
                      onOpenItem?.(index);
                    }}
                    className={`list-row ${hasMeta ? "list-row-has-meta" : ""} ${index === activeIndex ? "list-row-active" : ""}`}
                  >
                    <span
                      className={`row-marker ${index === activeIndex ? "row-marker-active" : ""}`}
                      aria-hidden="true"
                    >
                      {index === activeIndex ? ">" : " "}
                    </span>
                    <span className="row-main">
                      {project.title}
                      {project.hackathon ? (
                        <span className="hackathon-pill">[{project.hackathonWon ? "🏆 " : ""}{project.hackathon}]</span>
                      ) : null}
                    </span>
                    {hasMeta ? <span className="row-meta muted-text">{project.meta}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <article className="project-focus-card" aria-label="Selected project preview">
            <p className="project-focus-label">selected project</p>
            <h3 className="project-focus-title">
              {activeProject.title}
              {activeProject.hackathon ? (
                <span className="hackathon-pill">[{activeProject.hackathonWon ? "🏆 " : ""}{activeProject.hackathon}]</span>
              ) : null}
            </h3>
            {activeProject.stats ? (
              <p className="project-stats">{activeProject.stats}</p>
            ) : null}
            {activeProjectMeta ? (
              <p className="project-focus-meta muted-text">{activeProjectMeta}</p>
            ) : null}
            {activeProject.stack && activeProject.stack.length > 0 ? (
              <div className="project-focus-stack" aria-label="Project stack">
                {activeProject.stack.map((stackItem) => (
                  <span key={stackItem} className="project-stack-pill">
                    {stackItem}
                  </span>
                ))}
              </div>
            ) : null}
            <p className="project-focus-summary">{activeProjectSummary}</p>
            <div className="project-actions">
              {activeProject.demo && (
                <button
                  className="project-try"
                  type="button"
                  onClick={() => onOpenItem?.(activeIndex)}
                  aria-label={`Try ${activeProject.title}`}
                >
                  <Play size={11} fill="currentColor" /> try it
                </button>
              )}
              {renderLinks(activeProjectLinks)}
            </div>
          </article>
        </div>
      ) : (
        <div className="split-layout">
          <aside
            ref={projectList}
            className="split-list"
            aria-label="Projects list"
            onKeyDown={(event) => {
              if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
              event.preventDefault();
              const direction = event.key === "ArrowRight" ? 1 : -1;
              onSelectIndex((activeIndex + direction + projects.length) % projects.length);
            }}
          >
            {projects.map((project, index) => {
              const hasMeta = Boolean(project.meta);

              return (
                <button
                  type="button"
                  key={project.title}
                  aria-current={index === activeIndex}
                  tabIndex={index === activeIndex ? 0 : -1}
                  onClick={() => onSelectIndex(index)}
                  className={`split-list-item ${hasMeta ? "split-list-item-has-meta" : ""} ${index === activeIndex ? "split-list-item-active" : ""}`}
                >
                  <span
                    className={`row-marker ${index === activeIndex ? "row-marker-active" : ""}`}
                    aria-hidden="true"
                  >
                    {index === activeIndex ? ">" : " "}
                  </span>
                  <span className="row-main">
                    {project.title}
                    {project.hackathon ? (
                      <span className="hackathon-pill">[{project.hackathonWon ? "🏆 " : ""}{project.hackathon}]</span>
                    ) : null}
                  </span>
                  {hasMeta ? <span className="row-meta muted-text">{project.meta}</span> : null}
                </button>
              );
            })}
          </aside>

          <article className="split-detail" key={activeProject.title}>
            <div className="project-actions">
              <h3>
                {activeProject.title}
                {activeProject.hackathon && (
                  <span className="hackathon-pill">[{activeProject.hackathonWon ? "🏆 " : ""}{activeProject.hackathon}]</span>
                )}
              </h3>
              {renderLinks(activeProject.links)}
            </div>
            {activeProject.stats ? (
              <p className="project-stats">{activeProject.stats}</p>
            ) : null}
            {activeProjectMeta ? <p className="muted-text">{activeProjectMeta}</p> : null}
            <ProjectPreview project={activeProject} />
            <p>{activeProject.description}</p>
          </article>
        </div>
      )}
    </WindowShell>
  );
}

function ProjectPreview({ project }: { project: ProjectItem }) {
  const [showMedia, setShowMedia] = useState(false);
  const mediaLabel = project.video || project.image?.endsWith(".gif") ? "walkthrough" : "screenshot";

  return (
    <div className="project-preview">
      {project.demo && (project.video || project.image) && (
        <div className="preview-modes">
          <button type="button" aria-pressed={!showMedia} onClick={() => setShowMedia(false)}>
            try it
          </button>
          <button type="button" aria-pressed={showMedia} onClick={() => setShowMedia(true)}>
            {mediaLabel}
          </button>
        </div>
      )}
      {project.demo && !showMedia ? (
        <Suspense fallback={<div className="muted-hint">loading demo…</div>}>
          <ProjectDemo name={project.demo} />
        </Suspense>
      ) : project.video ? (
        <video src={project.video} autoPlay muted loop playsInline controls className="project-media-full" />
      ) : project.image ? (
        <img src={project.image} alt={project.title} className="project-media-full" />
      ) : null}
    </div>
  );
}
