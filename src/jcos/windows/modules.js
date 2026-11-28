import { User, FolderGit2, Briefcase, Cpu, GraduationCap, Mail } from 'lucide-react';
import AboutWindow from './panes/AboutWindow.jsx';
import ProjectsWindow from './panes/ProjectsWindow.jsx';
import ExperienceWindow from './panes/ExperienceWindow.jsx';
import SkillsWindow from './panes/SkillsWindow.jsx';
import EducationWindow from './panes/EducationWindow.jsx';
import ContactWindow from './panes/ContactWindow.jsx';

export const MODULES = [
  { id: 'about', Icon: User, color: '#FF7AB6', Component: AboutWindow, fit: true },
  { id: 'projects', Icon: FolderGit2, color: '#3DE6F0', Component: ProjectsWindow },
  { id: 'experience', Icon: Briefcase, color: '#FFD36B', Component: ExperienceWindow },
  { id: 'skills', Icon: Cpu, color: '#B07CE0', Component: SkillsWindow },
  { id: 'education', Icon: GraduationCap, color: '#7DF3A0', Component: EducationWindow },
  { id: 'contact', Icon: Mail, color: '#FF9A5C', Component: ContactWindow, size: 'sm' }
];

export const MODULE_IDS = MODULES.map((m) => m.id);
