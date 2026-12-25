import { expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Markdown } from './Markdown'

it('按 Markdown 渲染标题、列表、强调和表格', () => {
  render(<Markdown text={'## 需要做的事\n\n- **准备材料**\n- 核对时间\n\n| 项目 | 状态 |\n| --- | --- |\n| 日期 | 待定 |'} />)
  expect(screen.getByRole('heading', { name:'需要做的事' })).toBeInTheDocument()
  expect(screen.getByText('准备材料').tagName).toBe('STRONG')
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  expect(screen.getByRole('table')).toHaveTextContent('待定')
})
it('不执行原始 HTML 或 javascript 链接', () => {
  const {container} = render(<Markdown text={'<img src=x onerror="alert(1)"> [危险](javascript:alert(1))'} />)
  expect(container.querySelector('img')).toBeNull()
  expect(container.querySelector('a')?.getAttribute('href') ?? '').not.toMatch(/^javascript:/i)
})
