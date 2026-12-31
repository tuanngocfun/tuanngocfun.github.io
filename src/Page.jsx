import React from 'react'
import { readFileSync, readdirSync } from 'node:fs'
import {
  ArrowUpRight, ArrowUp, Menu, X, Mail, BookOpen, BriefcaseBusiness, UserRound,
  FolderOpen, GraduationCap, Layers, FileText, Sun, Moon, Music2, Leaf, ChevronDown,
  SkipForward, SkipBack, Play, Pause
} from 'lucide-react'
import { CHOICES } from './seasons/config.js'

const profile = key => JSON.parse(readFileSync('public/profile/' + key + '.json', 'utf8'))
export const about = profile('about')
export const { projects } = profile('projects')
const featuredCount = 4
const { experiences } = profile('experiences')
const { social } = profile('social')
const { collaboration, author, papers } = profile('publications')
const { education } = profile('education')
const { skills } = profile('skills')
const contact = key => social.find(item => item.network === key).href
const sections = [
  ['About', UserRound], ['Publications', BookOpen], ['Experience', BriefcaseBusiness],
  ['Projects', FolderOpen], ['Education', GraduationCap], ['Skills', Layers]
]

function SocialIcon({ network }) {
  if (network === 'email') return <Mail/>
  if (network === 'scholar') return <GraduationCap/>
  if (network === 'github' || network === 'linkedin') {
    const icon = network === 'github' ? 'github-1' : 'linkedin-3'
    return <span className={'brand ' + network} style={{ maskImage: 'url(icons/iconmonstr-' + icon + '.svg)' }} />
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    {network === 'x'
      ? <path d="M18.3 2H22l-8.1 9.2L23 22h-7.2l-5.6-6.8L4.3 22H.6l7.9-9L0 2h7.4l5 6.2ZM17 20h2L6.3 3.9H4Z"/>
      : <><circle cx="12" cy="12" r="11"/><path fill="var(--paper)" d="M5.4 8h1.9v10H5.4zM10 8h3.4c7.6 0 7.6 10 0 10H10zm1.8 1.6v6.8h1.6c5.2 0 5.2-6.8 0-6.8Z" fillRule="evenodd"/><circle cx="6.3" cy="5.5" r="1.2" fill="var(--paper)"/></>}
  </svg>
}

function Navigation() {
  return <header>
    <div className="identity">
      <a href="#about" className="profile">
        <img src="portrait.webp" width="104" height="104" alt=""/>
        <span>{about.name}<small>{about.role}</small></span>
      </a>
      <button id="toggle" aria-expanded="false" aria-controls="links" aria-label="Menu"><Menu/><X/></button>
    </div>
    <div id="links">
      <nav aria-label="Portfolio">{sections.map(([name, Icon]) =>
        <a key={name} href={'#' + name.toLowerCase()}><Icon/>{name}</a>)}</nav>
      <div className="contact">
        <p className="eyebrow">Contact</p>
        <div>{social.map(({ network, label, href }) =>
          <a key={network} href={href} rel="me"><SocialIcon network={network}/>{label}<ArrowUpRight/></a>)}</div>
      </div>
    </div>
    <div className="tools">
      <button id="theme" aria-label="Dark mode" aria-pressed="false" title="Toggle dark mode"><Moon/><Sun/></button>
      <button data-dialog="seasons" aria-label="Seasonal effects" title="Seasonal effects"><Leaf/><span>Seasonal effects</span></button>
      <button data-dialog="player" aria-label="Music player" title="Music player"><Music2/></button>
    </div>
  </header>
}

function Settings() {
  const tracks = readdirSync('public/audio').filter(f => f.endsWith('.mp3'))
  return <>
    <dialog id="seasons" aria-label="Seasonal effects">
      <form method="dialog"><h2>Seasonal effects</h2><button aria-label="Close"><X/></button></form>
      <label>Season
        <select autoComplete="off" id="season">{CHOICES.map(c =>
          <option key={c} value={c}>{c === 'auto' ? 'Automatic' : c[0].toUpperCase()+c.slice(1)}</option>)}</select>
      </label>
      <small>Automatic follows the seasons in the Northern Hemisphere.</small>
      <label>Motion
        <select autoComplete="off" id="motion" aria-describedby="motion-note">
          <option value="device">Follow device</option>
          <option value="play">Play animation</option>
          <option value="pause">Pause animation</option>
        </select>
      </label>
      <small id="motion-note" aria-live="polite"></small>
    </dialog>
    <dialog id="player" aria-label="Music player">
      <form method="dialog"><h2>Music</h2><button aria-label="Close"><X/></button></form>
      <label>Track<select id="track">{tracks.map(t => <option key={t} value={'audio/' + t}>{t.slice(0,-4)}</option>)}</select></label>
      <button id="play"><Play/>Play track</button>
      <audio hidden controls preload="none" aria-label="Playback"/>
      <div className="controls"><button id="prev"><SkipBack/>Previous</button><button id="next">Next<SkipForward/></button></div>
      <small role="status"></small>
    </dialog>
  </>
}

function Introduction() {
  const role = experiences[0]
  const upcoming = role.dateText.startsWith('From ') // not started yet, so say when
  return <>
    <div className="hero">
      <div className="landscape" aria-hidden="true">
        <img src="images/ninh-binh.webp" srcSet="landscape-small.webp 800w, images/ninh-binh.webp 1550w"
          sizes="(max-width: 700px) 100vw, (max-width: 1150px) 65vw, 850px" alt="" fetchPriority="high"/>
        <canvas/>
      </div>
      <div className="intro">
        <p className="eyebrow">{about.role}</p>
        <h1>{about.name}</h1>
        <p className="role"><strong>{role.title}{upcoming && ', from'+role.dateText.slice(4)}</strong><br/>{role.course}<br/>{role.subtitle}</p>
        <div className="actions">
          <a className="primary" href={about.resume}><FileText/>View résumé<ArrowUpRight/></a>
          <a href={contact('email')}><Mail/>Email me</a>
        </div>
      </div>
    </div>
    <section className="bio"><h2>About</h2>{about.bio.map(p => <p key={p}>{p}</p>)}</section>
  </>
}

function Publications() {
  return <section id="publications">
    <div className="heading"><h2>Publications</h2><a href={contact('scholar')}>Google Scholar <ArrowUpRight/></a></div>
    <p>{collaboration}</p>
    {papers.map(p => <article className="paper" key={p.doi}>
      <img src={p.art+'.svg'} alt="" width="144" height="106" loading="lazy"/>
      <div>
        <div className="venue">{p.venue} <span>pp. {p.pages}</span></div>
        <h3><a href={'https://doi.org/'+p.doi}>{p.title} <ArrowUpRight/></a></h3>
        <div className="authors">{p.authors.map((name,i) =>
          <React.Fragment key={name}>{i > 0 && ', '}{name === author ? <strong>{name}</strong> : name}</React.Fragment>)}</div>
        {p.preprint && <div className="more-links"><a href={p.preprint}>Free preprint<ArrowUpRight/></a></div>}
      </div>
    </article>)}
  </section>
}

function Timeline({ items }) {
  return items.map(item => <article key={item.title} className="timeline">
    <div className="date">{item.dateText || item.title}</div>
    <div>
      <h3>{item.dateText ? item.title : (item.cardTitle || item.cardSubtitle)}</h3>
      {item.course && <strong>{item.course}</strong>}
      <div>{item.subtitle || (item.cardTitle && item.cardSubtitle)}</div>
      {item.cardDetailedText && <small>{item.cardDetailedText}</small>}
      {item.workDescription?.map(line => <p key={line}>{line}</p>)}
      {item.tools && <small>{item.tools}</small>}
    </div>
  </article>)
}

function Project({ item, index }) {
  const [summary,...notes] = item.bodyText.replaceAll('**','').split('\n').map(line => line.replace(/^- /,''))
  return <article className="project">
    <figure>
      <div className="preview">
        <a href={item.image} aria-label={'Open '+(item.moving ? 'animation' : 'image')+' for '+item.title}>
          <img src={'project-'+index+'.webp'} width="480" height="270" alt="" loading="lazy"/>
        </a>
        {item.moving && <button hidden data-motion={'project-'+index+'-motion.webp'} aria-pressed="false"
          aria-label={'Play preview of '+item.title}><Play/><Pause/></button>}
      </div>
      {item.imageNote && <figcaption>{item.imageNote}</figcaption>}
    </figure>
    <div><h3>{item.title}</h3><p>{summary}</p>
      <details><summary>Project details <ChevronDown/></summary>
        {notes.length > 0 && <ul>{notes.map(line => <li key={line}>{line}</li>)}</ul>}
        <small>{item.tags.join(' · ')}</small>
      </details>
      <div className="more-links">{item.links.map(link => <a key={link.href} href={link.href}>{link.text}<ArrowUpRight/></a>)}</div>
    </div>
  </article>
}

export default function Page() {
  const title = about.name + ' | ' + about.role
  return <html lang="en">
    <head>
      <meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
      <title>{title}</title>
      <meta name="description" content={about.bio[0]}/>
      <meta property="og:title" content={title}/><meta property="og:description" content={about.bio[0]}/>
      <meta property="og:image" content="https://tuanngocfun.github.io/portrait.webp"/>
      <link rel="canonical" href="https://tuanngocfun.github.io/"/>
      <link rel="icon" href="portrait.webp"/><link rel="manifest" href="manifest.json"/>
      <script dangerouslySetInnerHTML={{__html:readFileSync('src/preferences.js','utf8')}}/>
      <link rel="stylesheet" href="style.css"/>
      <script type="module" src="main.js"></script>
    </head>
    <body>
      <a className="skip" href="#about">Skip to content</a>
      <Navigation/>
      <main id="about" tabIndex="-1">
        <Introduction/>
        <Publications/>
        <section id="experience"><h2>Experience</h2><Timeline items={experiences}/></section>
        <section id="projects"><h2>Projects</h2>
          <div className="grid">{projects.slice(0,featuredCount).map((item,i) => <Project key={item.title} item={item} index={i}/>)}</div>
          <details className="more"><summary>More projects ({projects.length-featuredCount})<ChevronDown/></summary>
            <div className="grid">{projects.slice(featuredCount).map((item,i) => <Project key={item.title} item={item} index={i+featuredCount}/>)}</div>
          </details>
        </section>
        <section id="education"><h2>Education</h2><Timeline items={education}/>
          <h3>Awards &amp; activities</h3>
          <ul>{about.awards.map(a => <li key={a}>{a}</li>)}</ul><p>{about.activities}</p>
        </section>
        <section id="skills"><h2>Skills</h2>
          <dl>{skills.map(s => <div key={s.title}><dt>{s.title}</dt><dd>{s.items.join(' · ')}</dd></div>)}</dl>
        </section>
        <footer><a href={contact('email')}><Mail/>{contact('email').slice(7)}</a><a href="#about">Back to top <ArrowUp/></a></footer>
      </main>
      <Settings/>
    </body>
  </html>
}
