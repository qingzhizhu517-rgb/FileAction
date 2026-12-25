import { expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ContextPreviewDialog } from './ContextPreviewDialog'

it('长文件预览将内容和确认操作放在独立区域', () => {
 const preview = { preview_id:'p', manifest_hash:'h', expires_at:new Date(Date.now()+60000).toISOString(), manifest:{ kind:'interpret', retrieval_mode:'full_text', model:{domain:'example.test',name:'synthetic'}, goal:'',message:'', documents:[{document_id:'d',document_version_id:'v',name:'长文档',segments:Array.from({length:100},(_,i)=>({id:String(i),text:`合成内容${i}`}))}],facts:[],history:[],coverage:'full_selected_text',character_counts:{},estimated_tokens:100 } } as any
 render(<MemoryRouter><ContextPreviewDialog preview={preview} busy={false} error={undefined} generationReady embedQueryConsent={false} onConsentChange={vi.fn()} onClose={vi.fn()} onConfirm={vi.fn()} /></MemoryRouter>)
 const dialog=screen.getByRole('dialog'); const confirm=within(dialog).getByRole('button',{name:'开始本次理解'})
 expect(confirm.closest('.preview-footer')).toBeInTheDocument()
 expect(confirm.closest('.preview-footer')).not.toContainElement(within(dialog).getByText('合成内容99'))
 expect(within(dialog).getByText('合成内容99').closest('.preview-scroll')).toBeInTheDocument()
})

it('模型提问直接出现在对话消息中', async () => {
 const { ChatAnswer } = await import('./ChatAnswer')
 const answer={summary:'我读完了这份文件。',questions:['你希望我先帮你完成哪一部分？'],unknowns:[],claims:[],memory_candidates:[],action_candidates:[],coverage:'full_selected_text',artifact:null} as any
 render(<ChatAnswer answer={answer} snapshot={{manifest:{documents:[],facts:[]}} as any} />)
 expect(screen.getByText('我读完了这份文件。')).toBeInTheDocument()
 expect(screen.getByText('你希望我先帮你完成哪一部分？')).toBeInTheDocument()
 expect(screen.queryByText('这份文件，与你的关系')).not.toBeInTheDocument()
})
