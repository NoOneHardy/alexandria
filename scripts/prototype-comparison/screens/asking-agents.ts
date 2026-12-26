const LONG_NAME =
  'Donaudampfschifffahrtsgesellschaftskapitän Research Companion for Idea Collections (Preview)'

/** The Agents of the prototype, as the server describes them. */
export const ASKING_AGENTS = {
  claude: {
    agentName: 'Claude',
    returnAddress: {
      kind: 'website',
      address: 'claude.ai',
      mainDomain: 'claude.ai'
    }
  },
  strange: {
    agentName: 'Claude',
    returnAddress: {
      kind: 'website',
      address: 'claude-ai.login-helper.example',
      mainDomain: 'login-helper.example'
    }
  },
  app: {
    agentName: 'Fernschreiber',
    returnAddress: {
      kind: 'app',
      address: 'fernschreiber://connected',
      mainDomain: null
    }
  },
  appWithLongName: {
    agentName: LONG_NAME,
    returnAddress: {
      kind: 'app',
      address: 'fernschreiber://connected',
      mainDomain: null
    }
  },
  unnamed: {
    agentName: null,
    returnAddress: {
      kind: 'device',
      address: '127.0.0.1:53124',
      mainDomain: null
    }
  },
  long: {
    agentName: LONG_NAME,
    returnAddress: {
      kind: 'website',
      address: 'agents.research-companion.example',
      mainDomain: 'research-companion.example'
    }
  }
} as const
