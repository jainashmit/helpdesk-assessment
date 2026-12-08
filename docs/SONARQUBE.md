# SonarQube Cloud summary template

Fill this template after running the analysis. Do not paste the SonarQube token into this document.

## Analysis details

| Field | Result |
| --- | --- |
| Project | `[project name]` |
| Project key | `[project key]` |
| Organization | `[organization key]` |
| Branch | `[branch name]` |
| Commit | `[commit SHA]` |
| Analysis date | `[YYYY-MM-DD]` |
| Scanner version | `[scanner version]` |
| SonarQube Cloud URL | `https://sonarcloud.io` |

## Commands used

```powershell
$env:SONAR_TOKEN = "[set privately]"
$env:SONAR_ORGANIZATION = "[organization key]"
$env:SONAR_HOST_URL = "https://sonarcloud.io"
npm run test:coverage
npm run sonar
```

## Quality gate

- Status: `[PASSED / FAILED]`
- New-code coverage: `[percentage]` (required: `80%`)
- New issues: `[count]`
- Accepted issues: `[count]`
- Duplications: `[percentage]`
- Security hotspots: `[count]`

## Findings and follow-up

| Category | Result or issue | Action | Owner | Due date |
| --- | --- | --- | --- | --- |
| Bugs | `[none or finding]` | `[action]` | `[name]` | `[date]` |
| Vulnerabilities | `[none or finding]` | `[action]` | `[name]` | `[date]` |
| Code smells | `[none or finding]` | `[action]` | `[name]` | `[date]` |
| Coverage | `[result]` | `[action]` | `[name]` | `[date]` |

## Reproduction notes

Record the relevant SonarQube Cloud project URL, the command output summary, and any quality-gate condition that needs follow-up. Keep tokens, passwords, Auth0 secrets, and database URLs out of this file.
