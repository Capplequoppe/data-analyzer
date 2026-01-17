import { useState } from 'react'
import { Entity, ValueObject } from '@domain/shared'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'

// Verify path aliases work by using domain classes
class TestEntity extends Entity<string> {
  constructor(id: string) {
    super(id);
  }
}

interface TestProps {
  value: string;
}

class TestValue extends ValueObject<TestProps> {
  get value(): string {
    return this.props.value;
  }
}

function App() {
  const [count, setCount] = useState(0)

  // Create instances to verify classes work
  const entity = new TestEntity('test-id');
  const value = new TestValue({ value: 'test' });

  return (
    <>
      <div>
        <a href="https://vite.dev" target="_blank">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://react.dev" target="_blank">
          <img src={reactLogo} className="logo react" alt="React logo" />
        </a>
      </div>
      <h1>Data Lens</h1>
      <div className="card">
        <button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </button>
        <p>
          Entity ID: {entity.id} | Value: {value.value}
        </p>
      </div>
      <p className="read-the-docs">
        Browser-based data analysis tool powered by DuckDB
      </p>
    </>
  )
}

export default App
