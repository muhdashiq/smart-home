# Codex product workflow

Home Display includes all six [agent definitions](.codex/agents/). Open the repository root as a trusted Codex workspace, start a fresh chat, and run the [installation check](#check-the-installation). The [project instructions](AGENTS.md) describe the handoffs, and the [decision guide](docs/decisions/README.md) explains how to record trade-offs.

## Install in another project

For a new project, extract the ZIP, open the extracted folder as a trusted local Codex workspace, and start a new session there. For an existing application, follow the steps below.

### Add it to an existing project

1. Extract the ZIP to a separate folder. In Terminal, open the folder that contains this guide and `AGENTS.md`. The six role files are in the hidden `.codex/agents/` directory.
2. Run the following commands in the same terminal, replacing the example project path with the root of your application.

   ```sh
   setup_dir="$PWD"
   project_dir="/absolute/path/to/your/application"
   (
     cd "$project_dir" || exit 1
     mkdir -p .codex/agents || exit 1
     for source in "$setup_dir"/.codex/agents/*.toml; do
       target=".codex/agents/${source##*/}"
       if [ -e "$target" ] || [ -L "$target" ]; then
         printf 'Already exists, review manually: %s\n' "$target"
       else
         cp -n "$source" "$target" || exit 1
       fi
     done
   )
   ```

3. Review any filename collisions alongside the supplied definitions. Also check whether an existing role uses one of the six names under a different filename. Keep one definition per role name.
4. Merge the supplied `AGENTS.md` workflow into your project's active root instructions. If the project has no root instructions, copy the supplied file to its root. A nonempty `AGENTS.override.md` takes precedence over `AGENTS.md` in the same directory. If you start sessions in a subdirectory, check its instructions for conflicting workflow rules.
5. If your project already records decisions, keep its convention and import the included design-round decision under a project decision ID. Otherwise, copy both Markdown files from `docs/decisions/` to the same relative directory in the project. If a path already exists, merge the content or allocate an unused decision ID and update its link. Start a fresh local Codex session in the trusted project root.

## Check the installation

Paste this prompt into the new session. In the CLI, `/subagents` lets you inspect the threads that actually ran.

> Run a read-only installation check. Spawn one instance each of PRODUCT_MANAGER, SENIOR_PRODUCT_DESIGNER, PRINCIPAL_ENGINEER, DEVELOPER, CODE_REVIEWER, and SENIOR_USER_QA using their configured agent types. Each should return its role and one handoff it owns. Run them in batches if needed. Report which agents responded and any unavailable role. Leave project files untouched.

## Give the team a requirement

> Let me choose between a 12-hour and a 24-hour clock for a household display. Use the workspace product workflow from requirement review through implementation and acceptance. Include the QA results and IDs for any trade-offs.

The workflow also applies to ordinary feature requests. To explore an idea before implementation, state the stopping point in your request, such as “Stop after the PM and designer agree.”

Codex documents project-scoped agent definitions, delegation from workspace instructions, and instruction-file precedence. [Custom agents](https://developers.openai.com/codex/subagents) · [Project instructions](https://developers.openai.com/codex/guides/agents-md)
