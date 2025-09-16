class AIValidator {
  constructor() {
    this.schemas = {
      itinerary: this.buildItinerarySchema(),
      personalization: this.buildPersonalizationSchema(),
      replanning: this.buildReplanningSchema(),
      summary: this.buildSummarySchema()
    };
  }

  async validateItinerary(response) {
    try {
      // Parse JSON response
      let data;
      if (typeof response === 'string') {
        data = JSON.parse(response);
      } else if (response.content) {
        data = JSON.parse(response.content);
      } else {
        data = response;
      }

      const errors = [];
      const warnings = [];

      // Validate required top-level fields
      const requiredFields = ['trip_id', 'user', 'summary', 'days'];
      for (const field of requiredFields) {
        if (!data[field]) {
          errors.push(`Missing required field: ${field}`);
        }
      }

      // Validate user object
      if (data.user) {
        const userFields = ['name', 'language', 'currency'];
        for (const field of userFields) {
          if (!data.user[field]) {
            errors.push(`Missing user field: ${field}`);
          }
        }
      }

      // Validate summary object
      if (data.summary) {
        const summaryFields = ['total_cost', 'currency', 'duration_days', 'main_themes', 'human', 'top_3_justifications'];
        for (const field of summaryFields) {
          if (!data.summary[field]) {
            errors.push(`Missing summary field: ${field}`);
          }
        }

        // Validate summary data types
        if (typeof data.summary.total_cost !== 'number') {
          errors.push('summary.total_cost must be a number');
        }
        if (!Array.isArray(data.summary.main_themes)) {
          errors.push('summary.main_themes must be an array');
        }
        if (!Array.isArray(data.summary.top_3_justifications)) {
          errors.push('summary.top_3_justifications must be an array');
        }
      }

      // Validate days array
      if (Array.isArray(data.days)) {
        data.days.forEach((day, index) => {
          const dayErrors = this.validateDay(day, index);
          errors.push(...dayErrors);
        });
      } else {
        errors.push('days must be an array');
      }

      // Validate bookable_items if present
      if (data.bookable_items && Array.isArray(data.bookable_items)) {
        data.bookable_items.forEach((item, index) => {
          const itemErrors = this.validateBookableItem(item, index);
          errors.push(...itemErrors);
        });
      }

      // Check for reasonable values
      if (data.summary && data.summary.total_cost < 0) {
        warnings.push('Total cost is negative');
      }

      if (data.days && data.days.length === 0) {
        warnings.push('No days in itinerary');
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings,
        data: errors.length === 0 ? data : null
      };

    } catch (error) {
      return {
        isValid: false,
        errors: [`JSON parsing error: ${error.message}`],
        warnings: [],
        data: null
      };
    }
  }

  validateDay(day, index) {
    const errors = [];
    const dayPrefix = `day[${index}]`;

    // Required fields
    const requiredFields = ['date', 'day_index', 'segments', 'daily_cost'];
    for (const field of requiredFields) {
      if (day[field] === undefined || day[field] === null) {
        errors.push(`${dayPrefix} missing required field: ${field}`);
      }
    }

    // Validate date format
    if (day.date && !this.isValidDate(day.date)) {
      errors.push(`${dayPrefix} invalid date format: ${day.date}`);
    }

    // Validate day_index
    if (typeof day.day_index !== 'number' || day.day_index < 1) {
      errors.push(`${dayPrefix} day_index must be a positive number`);
    }

    // Validate daily_cost
    if (typeof day.daily_cost !== 'number' || day.daily_cost < 0) {
      errors.push(`${dayPrefix} daily_cost must be a non-negative number`);
    }

    // Validate segments
    if (Array.isArray(day.segments)) {
      day.segments.forEach((segment, segIndex) => {
        const segmentErrors = this.validateSegment(segment, index, segIndex);
        errors.push(...segmentErrors);
      });
    } else {
      errors.push(`${dayPrefix} segments must be an array`);
    }

    return errors;
  }

  validateSegment(segment, dayIndex, segmentIndex) {
    const errors = [];
    const segmentPrefix = `day[${dayIndex}].segment[${segmentIndex}]`;

    // Required fields
    const requiredFields = ['time_start', 'time_end', 'type', 'title', 'estimated_cost'];
    for (const field of requiredFields) {
      if (segment[field] === undefined || segment[field] === null) {
        errors.push(`${segmentPrefix} missing required field: ${field}`);
      }
    }

    // Validate time format
    if (segment.time_start && !this.isValidTime(segment.time_start)) {
      errors.push(`${segmentPrefix} invalid time_start format: ${segment.time_start}`);
    }
    if (segment.time_end && !this.isValidTime(segment.time_end)) {
      errors.push(`${segmentPrefix} invalid time_end format: ${segment.time_end}`);
    }

    // Validate type
    const validTypes = ['visit', 'travel', 'food', 'rest', 'booked_activity'];
    if (segment.type && !validTypes.includes(segment.type)) {
      errors.push(`${segmentPrefix} invalid type: ${segment.type}. Must be one of: ${validTypes.join(', ')}`);
    }

    // Validate cost
    if (typeof segment.estimated_cost !== 'number' || segment.estimated_cost < 0) {
      errors.push(`${segmentPrefix} estimated_cost must be a non-negative number`);
    }

    return errors;
  }

  validateBookableItem(item, index) {
    const errors = [];
    const itemPrefix = `bookable_item[${index}]`;

    // Required fields
    const requiredFields = ['type', 'provider', 'inventory_id', 'price', 'currency'];
    for (const field of requiredFields) {
      if (item[field] === undefined || item[field] === null) {
        errors.push(`${itemPrefix} missing required field: ${field}`);
      }
    }

    // Validate type
    const validTypes = ['accommodation', 'transport', 'experience', 'flight'];
    if (item.type && !validTypes.includes(item.type)) {
      errors.push(`${itemPrefix} invalid type: ${item.type}. Must be one of: ${validTypes.join(', ')}`);
    }

    // Validate price
    if (typeof item.price !== 'number' || item.price < 0) {
      errors.push(`${itemPrefix} price must be a non-negative number`);
    }

    // Validate boolean fields
    if (item.cancellable !== undefined && typeof item.cancellable !== 'boolean') {
      errors.push(`${itemPrefix} cancellable must be a boolean`);
    }
    if (item.book_after_payment !== undefined && typeof item.book_after_payment !== 'boolean') {
      errors.push(`${itemPrefix} book_after_payment must be a boolean`);
    }

    return errors;
  }

  isValidDate(dateString) {
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date) && dateString.match(/^\d{4}-\d{2}-\d{2}$/);
  }

  isValidTime(timeString) {
    return timeString.match(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/);
  }

  buildItinerarySchema() {
    return {
      type: 'object',
      required: ['trip_id', 'user', 'summary', 'days'],
      properties: {
        trip_id: { type: 'string' },
        user: {
          type: 'object',
          required: ['name', 'language', 'currency'],
          properties: {
            name: { type: 'string' },
            language: { type: 'string' },
            currency: { type: 'string' }
          }
        },
        summary: {
          type: 'object',
          required: ['total_cost', 'currency', 'duration_days', 'main_themes', 'human', 'top_3_justifications'],
          properties: {
            total_cost: { type: 'number', minimum: 0 },
            currency: { type: 'string' },
            duration_days: { type: 'number', minimum: 1 },
            main_themes: { type: 'array', items: { type: 'string' } },
            human: { type: 'string', minLength: 50 },
            top_3_justifications: { type: 'array', items: { type: 'string' }, minItems: 3, maxItems: 3 }
          }
        },
        days: {
          type: 'array',
          items: {
            type: 'object',
            required: ['date', 'day_index', 'segments', 'daily_cost'],
            properties: {
              date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
              day_index: { type: 'number', minimum: 1 },
              segments: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['time_start', 'time_end', 'type', 'title', 'estimated_cost'],
                  properties: {
                    time_start: { type: 'string', pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' },
                    time_end: { type: 'string', pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' },
                    type: { type: 'string', enum: ['visit', 'travel', 'food', 'rest', 'booked_activity'] },
                    title: { type: 'string' },
                    place_id: { type: 'string' },
                    address: { type: 'string' },
                    estimated_cost: { type: 'number', minimum: 0 },
                    notes: { type: 'string' },
                    booking_reference: { type: 'string' }
                  }
                }
              },
              daily_cost: { type: 'number', minimum: 0 },
              hidden_gem: { type: 'string' }
            }
          }
        }
      }
    };
  }

  buildPersonalizationSchema() {
    return {
      type: 'object',
      required: ['modified_itinerary', 'changes_summary'],
      properties: {
        modified_itinerary: { $ref: '#/definitions/itinerary' },
        changes_summary: {
          type: 'array',
          items: {
            type: 'object',
            required: ['change_type', 'description', 'reasoning'],
            properties: {
              change_type: { type: 'string' },
              description: { type: 'string' },
              reasoning: { type: 'string' }
            }
          }
        }
      }
    };
  }

  buildReplanningSchema() {
    return {
      type: 'object',
      required: ['adapted_itinerary', 'changes_made'],
      properties: {
        adapted_itinerary: { $ref: '#/definitions/itinerary' },
        changes_made: {
          type: 'array',
          items: {
            type: 'object',
            required: ['original', 'modified', 'reason'],
            properties: {
              original: { type: 'string' },
              modified: { type: 'string' },
              reason: { type: 'string' }
            }
          }
        }
      }
    };
  }

  buildSummarySchema() {
    return {
      type: 'object',
      required: ['human_summary', 'key_highlights'],
      properties: {
        human_summary: { type: 'string', minLength: 50 },
        key_highlights: {
          type: 'array',
          items: { type: 'string' }
        },
        excitement_score: { type: 'number', minimum: 0, maximum: 10 }
      }
    };
  }
}

module.exports = AIValidator;
