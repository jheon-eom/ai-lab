const code = 'https://code.claude.com/docs/en/'
const platform = 'https://platform.claude.com/docs/en/'
const paper = 'https://arxiv.org/abs/'
export const sources = {
  agent: ['Claude Code의 작업 흐름', code + 'how-claude-code-works'],
  tools: ['Claude의 도구 호출', platform + 'agents-and-tools/tool-use/overview'],
  prompt: ['Anthropic 프롬프트 설계', platform + 'build-with-claude/prompt-engineering/overview'],
  sampling: [
    'Transformers의 생성과 샘플링',
    'https://huggingface.co/docs/transformers/en/generation_strategies',
  ],
  attention: ['Attention Is All You Need', paper + '1706.03762'],
  examples: ['Language Models are Few-Shot Learners', paper + '2005.14165'],
  long: ['Lost in the Middle', paper + '2307.03172'],
  training: ['Training language models to follow instructions with human feedback', paper + '2203.02155'],
  commands: ['Claude Code 명령어', code + 'commands'],
  memory: ['Claude Code 프로젝트 메모리', code + 'memory'],
  cache: ['Anthropic 프롬프트 캐시', platform + 'build-with-claude/prompt-caching'],
  kv: ['Transformers의 KV 캐시', 'https://huggingface.co/docs/transformers/en/cache_explanation'],
  code: ['Claude 도구 결과와 컨텍스트', platform + 'agents-and-tools/tool-use/manage-tool-context'],
  effort: ['Anthropic effort 설정', platform + 'build-with-claude/effort'],
  delegation: ['Claude Code 서브 에이전트', code + 'sub-agents'],
  skills: ['Claude Code 스킬', code + 'skills'],
  mcp: ['MCP 아키텍처', 'https://modelcontextprotocol.io/docs/learn/architecture'],
  search: ['Claude Code MCP 연결과 도구 검색', code + 'mcp'],
  loop: ['Claude Code 예약 실행', code + 'scheduled-tasks'],
  hooks: ['Claude Code 훅', code + 'hooks'],
  practice: ['Claude Code 실무 지침', code + 'best-practices'],
}
