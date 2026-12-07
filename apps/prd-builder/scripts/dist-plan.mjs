// What `npm run dist:mac` and `dist:win` will do, from the environment alone (C-0091): the electron-builder arguments and
// a plain line for each choice. Signing and notarization are used only when their credentials are present; when they are
// not, the build goes on unsigned and says so. Nothing here reads or prints a secret's value.
export function plan(target, env) {
  const notes = []
  const args = ['--publish', 'never']
  if (target === 'mac') {
    args.unshift('--mac', '--arm64', '--x64')
    const notarize = Boolean((env.APPLE_API_KEY && env.APPLE_API_KEY_ID && env.APPLE_API_ISSUER) || (env.APPLE_ID && env.APPLE_APP_SPECIFIC_PASSWORD && env.APPLE_TEAM_ID))
    if (env.CSC_NAME) {
      args.push(`-c.mac.identity=${env.CSC_NAME}`, '-c.mac.hardenedRuntime=true')
      notes.push('Signing with the Developer ID named in CSC_NAME.')
      if (notarize) { args.push('-c.mac.notarize=true'); notes.push('Notarizing with the Apple credentials in the environment.') }
      else notes.push('Not notarized: no Apple notarization credentials in the environment.')
    } else {
      notes.push('Not signed with a Developer ID: CSC_NAME is not set, so the app carries only an ad-hoc signature and macOS will warn on first launch.')
      if (notarize) notes.push('Notarization credentials are set but are skipped: notarizing needs the Developer ID signature too.')
    }
  } else if (target === 'win') {
    args.unshift('--win', 'nsis', '--x64')
    if (env.WIN_CSC_LINK && env.WIN_CSC_KEY_PASSWORD) notes.push('Signing with the certificate in WIN_CSC_LINK (electron-builder reads it itself).')
    else notes.push('Not signed: WIN_CSC_LINK and WIN_CSC_KEY_PASSWORD are not both set, so Windows SmartScreen will warn on first launch.')
  } else throw new Error('Say which installer: mac or win.')
  return { args, notes }
}
