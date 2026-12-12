-- 0134_project_instructions · the project's standing instructions for Pantara AI (client call 2026-12-07, 10:52: "shared prompts and files
-- to preserve project context"; the files are the project's documents, 0080). Written by the project's own company on the venture brief;
-- every conversation about the project and every piece Pantara AI makes for it follows them. Never shown to an invited or hired company:
-- it is not one of the shareable sections (design/39).
alter table venture_briefs add column instructions text null check (char_length(instructions) <= 2000);
