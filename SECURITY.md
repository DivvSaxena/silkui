# Security policy

## Reporting a vulnerability

Please do not open a public issue for security problems.

- Use GitHub's **Report a vulnerability** button on the Security tab of this repository (private advisory), or
- email **divv@divvlaunches.com** with "Silk UI security" in the subject.

Include the component, version or commit, steps to reproduce and the impact you expect. We acknowledge reports within 48 hours and tell you what happens next. Please give us a reasonable time to fix the issue before disclosing it.

## Scope

- Component source in `registry/silk/` and the registry files in `public/r/`.
- The install commands documented in the README.

The silkui.dev website, its accounts and payments are run separately. Report issues with them the same way.

## Supported versions

Only the latest commit on `main` is supported. Components are copied into your project, so update by running the shadcn command again.
